// Copies the original Bathroom Collection series (Kepler, Titan, Magnus, Vega,
// Libra, Rosetta, Flora), which used to be built into the frontend, into the
// database, so they can be edited on the dashboard. Each keeps its wording,
// photos and place on the page; photos are saved to the uploads folder.
//
// Run it once per database, right after deploying the code that came with it
// (nothing is written without --apply):
//   npx ts-node src/scripts/importBathroomSeries.ts --owner a@x.com [--apply]
// On the server, after building:
//   node dist/scripts/importBathroomSeries.js --owner a@x.com [--apply]
//
// --owner is the account shown as "Added by" on the dashboard; it must have
// the data entry or admin role. Running it again skips every series that is
// already there, even renamed (but would bring back one deleted since).

import { readFile } from "node:fs/promises";
import path from "node:path";
import { PAGE_ORDER, TRANSACTION_OPTIONS } from "../collections";
import { MARKETS } from "../geo";
import { prisma } from "../prisma";
import { UPLOADS_DIR, deleteUploads, saveUpload } from "../storage";
import { GLAZES, ORIGINAL_SERIES, type OriginalSeries } from "./originalBathroomSeries";

const PHOTOS_DIR = path.resolve(__dirname, "../../prisma/bathroom-series");

// Fixed ids, so a series is recognised after being renamed.
const rowId = (series: OriginalSeries) => `original-${series.id}`;

type Entry = { original: OriginalSeries } | { existingId: string; position: number };

const main = async () => {
  const args = process.argv.slice(2);
  const ownerIndex = args.indexOf("--owner");
  const email = ownerIndex >= 0 ? args[ownerIndex + 1] : undefined;
  if (!email || email.startsWith("--")) {
    throw new Error("Usage: importBathroomSeries --owner a@x.com [--apply]");
  }
  const apply = args.includes("--apply");

  const owner = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, role: { in: ["data_entry", "admin"] } },
    select: { email: true },
  });
  if (!owner) throw new Error(`No data entry or admin account with the email ${email}`);

  const existing = await prisma.bathroomSeries.findMany({
    orderBy: PAGE_ORDER,
    select: { id: true, slug: true, name: true, position: true },
  });
  const missing = ORIGINAL_SERIES.filter((series) => {
    const found = existing.find((row) => row.id === rowId(series) || row.slug === series.id);
    if (found) console.log(`SKIPPED  ${series.name}: already in the database as "${found.name}"`);
    return !found;
  });
  if (!missing.length) {
    console.log("Nothing to import.");
    return;
  }

  // The page's order up to now: the original series in their order, with each
  // added one slotted in at its position. Ones without a position stay last.
  const order: Entry[] = missing.map((original) => ({ original }));
  let lastIndex = -1;
  for (const row of existing) {
    if (row.position === null) continue;
    const index = Math.min(Math.max(row.position - 1, lastIndex + 1), order.length);
    order.splice(index, 0, { existingId: row.id, position: row.position });
    lastIndex = index;
  }

  // Read every photo first, so a missing one stops this before any change.
  const photos = new Map<string, Buffer>();
  for (const series of missing) {
    for (const file of [series.cover, ...series.pieces.map((piece) => piece.image)]) {
      if (!photos.has(file)) photos.set(file, await readFile(path.join(PHOTOS_DIR, file)));
    }
  }

  order.forEach((entry, index) => {
    if ("original" in entry) {
      const { name, pieces } = entry.original;
      console.log(`${apply ? "ADDING   " : "WOULD ADD"} ${index + 1}. ${name} (${pieces.length} pieces)`);
    }
  });
  if (!apply) {
    console.log(`\n${photos.size} photos would be saved to ${UPLOADS_DIR}`);
    console.log("Dry run: nothing written. Run again with --apply to save.");
    return;
  }

  const urls = new Map<string, string>();
  try {
    for (const [file, buffer] of photos) urls.set(file, await saveUpload(buffer, "image/jpeg"));

    await prisma.$transaction(async (tx) => {
      for (const [index, entry] of order.entries()) {
        const position = index + 1;
        if ("existingId" in entry) {
          if (entry.position !== position) {
            await tx.bathroomSeries.update({ where: { id: entry.existingId }, data: { position } });
          }
          continue;
        }
        const { original } = entry;
        await tx.bathroomSeries.create({
          data: {
            id: rowId(original),
            slug: original.id,
            name: original.name,
            description: original.description,
            cover: urls.get(original.cover)!,
            pieces: original.pieces.map((piece) => ({
              ...piece,
              image: urls.get(piece.image)!,
              ...(piece.colors
                ? { colors: piece.colors.map((name) => ({ name, hex: GLAZES[name] })) }
                : {}),
            })),
            position,
            markets: [...MARKETS],
            createdByEmail: owner.email,
          },
        });
      }
    }, TRANSACTION_OPTIONS);
  } catch (err) {
    await deleteUploads(urls.values());
    throw err;
  }
  console.log(`\nDone: ${missing.length} series and ${photos.size} photos saved.`);
};

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
