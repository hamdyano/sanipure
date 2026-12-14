import { Fragment, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import RevealSection from "../components/shared/RevealSection";
import factoryThree from "../assets/who we are photos/factory 3.jpg";
import factoryFour from "../assets/who we are photos/factory 4.jpg";
import factoryFive from "../assets/who we are photos/factory 5.jpg";
import whoWeAreVideo from "../assets/who we are photos/who we are video.mp4";

// The three photos under the hero, each with the text shown in the card
// below it while that photo is picked.
const stories = [
  {
    src: factoryThree,
    alt: "Sanipure rimless toilets and customizable shower trays",
    heading: "Design Without Limits & Rimless Technology",
    points: [
      {
        title: "Tailored to Every Space.",
        text: "An extensive selection of styles, colors, and sizes to customizable shower trays tailored with decorative prints and flexible cutting options, every detail is created to complement your space. Our free-standing washbasins are thoughtfully designed with integrated accessories, delivering a complete solution that brings together elegance, practicality, and effortless installation.",
      },
      {
        title: "Cleaner by Design.",
        text: "No rims. No hidden bacteria. Our Rimless toilets improve hygiene and make cleaning up to 70% easier, ensuring a cleaner bathroom with every flush.",
      },
    ],
  },
  {
    src: factoryFour,
    alt: "Sanipure HydroJet water-saving toilet technology",
    heading: "HydroJet Flush & Water Saving",
    points: [
      {
        title: "Powerful With Less Water.",
        text: "Our HydroJet flushing technology delivers a strong, thorough flush using only 4.5 liters, saving water with every use without compromising on performance.",
      },
      {
        title: "Better for Every Home.",
        text: "Lower water consumption means lower bills and a smaller footprint, making HydroJet the responsible choice for homes, hotels and large projects alike.",
      },
    ],
  },
  {
    src: factoryFive,
    alt: "Sanipure first grade quality manufacturing",
    heading: "First-Grade Quality Manufacturing",
    points: [
      {
        title: "Made to the Highest Standards.",
        text: "Advanced manufacturing, premium materials and strict quality control at every stage, with sustainable practices behind every piece that leaves our factory.",
      },
      {
        title: "Trusted Worldwide, Guaranteed for Life.",
        text: "Sanipure sanitaryware is trusted in Egypt and 14 markets around the world, and covered by a lifetime guarantee against manufacturing defects.",
      },
    ],
  },
];

type Story = (typeof stories)[number];

const StoryText = ({ story }: { story: Story }) => (
  <>
    <h2 className="text-3xl font-semibold text-white sm:text-4xl md:text-5xl">{story.heading}</h2>
    {story.points.map((point) => (
      <div key={point.title}>
        <h3 className="mt-6 text-xl font-semibold text-white sm:mt-8 sm:text-2xl md:text-3xl">
          {point.title}
        </h3>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/80 sm:mt-4 sm:text-lg md:text-xl">
          {point.text}
        </p>
      </div>
    ))}
  </>
);

const WhoWeArePage = () => {
  const [activeStory, setActiveStory] = useState(0);
  const story = stories[activeStory];

  return (
    <div className="flow-root bg-black">
      <section className="relative h-screen w-full overflow-hidden bg-black">
        {/* The video has a dark band along its top edge, which showed as a
            black gap under the header. The video is raised past the top of
            the section (overflow-hidden clips it) so the picture starts right
            under the header. Raise the -top/h pair together to clip more. */}
        <video
          className="absolute inset-x-0 -top-[12%] h-[112%] w-full object-cover"
          src={whoWeAreVideo}
          autoPlay
          muted
          loop
          playsInline
        />

        <motion.div
          className="absolute inset-0 bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />

        <motion.div
          className="relative z-10 flex h-full flex-col items-start justify-center px-6 text-left sm:px-12 lg:px-20"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
        >
          <h1 className="font-brand text-[clamp(40px,8vw,96px)] font-medium uppercase leading-[0.95] tracking-normal text-white">
            Who
            <br />
            We Are
          </h1>
          <div className="mt-5 h-[3px] w-24 bg-white" />
        </motion.div>
      </section>

      <section className="mt-20 bg-black pb-16 md:mt-28 md:pb-20">
        {/* Each photo has its own text. On phones the photos are stacked and
            each one has its text card right under it. From tablets up the
            photos sit in a row over one shared card, which shows the text of
            the photo being hovered (or tapped). */}
        <RevealSection className="grid grid-cols-1 gap-1 sm:grid-cols-3">
          {stories.map((story, index) => {
            const isActive = index === activeStory;
            return (
              <Fragment key={story.src}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveStory(index)}
                  onFocus={() => setActiveStory(index)}
                  onClick={() => setActiveStory(index)}
                  aria-pressed={isActive}
                  className="relative block aspect-[3/4] w-full cursor-pointer transition-transform duration-500 ease-out hover:z-20 hover:scale-110 hover:shadow-2xl focus-visible:z-20 focus-visible:scale-110"
                >
                  <img
                    src={story.src}
                    alt={story.alt}
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 bottom-0 h-[3px] bg-white transition-opacity duration-300 ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </button>
                {/* Phones only: this photo's own text, under it. */}
                <div className="relative z-10 -mt-10 mx-4 mb-10 rounded-3xl bg-neutral-900 px-6 py-10 sm:hidden">
                  <StoryText story={story} />
                </div>
              </Fragment>
            );
          })}
        </RevealSection>

        <RevealSection
          delay={0.15}
          className="relative -mt-10 mx-4 hidden rounded-3xl bg-neutral-900 px-6 py-12 sm:block sm:-mt-16 sm:mx-8 lg:mx-12 lg:px-16 xl:px-24"
        >
          <div id="who-we-are-story" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeStory}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <StoryText story={story} />
              </motion.div>
            </AnimatePresence>
          </div>
        </RevealSection>
      </section>
    </div>
  );
};

export default WhoWeArePage;