
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./FashionExperience.css";

const outfits = [
    {
        name: "CASUAL",
        subtitle: "Effortless everyday style.",
        image: "/fashion/casual.png",
        number: "01",
    },
    {
        name: "SMART CASUAL",
        subtitle: "Refined looks for every occasion.",
        image: "/fashion/smart-casual.png",
        number: "02",
    },
    {
        name: "STREET STYLE",
        subtitle: "Make your presence unforgettable.",
        image: "/fashion/street-style.png",
        number: "03",
    },
    {
        name: "FORMAL",
        subtitle: "Confidence, tailored to perfection.",
        image: "/fashion/formal.png",
        number: "04",
    },
    {
        name: "MAFIA LOOK",
        subtitle: "Power dressed in timeless elegance.",
        image: "/fashion/mafia-look.png",
        number: "05",
    },
];

export default function FashionExperience() {
    const sectionRef = useRef<HTMLElement>(null);
    const [active, setActive] = useState(0);

    // Preload all outfit images
    useEffect(() => {
        outfits.forEach((outfit) => {
            const image = new Image();
            image.src = outfit.image;
        });
    }, []);

    // Scroll-controlled outfit switching
    useEffect(() => {
        let frameId = 0;

        const updateOutfit = () => {
            cancelAnimationFrame(frameId);

            frameId = requestAnimationFrame(() => {
                if (!sectionRef.current) return;

                const rect = sectionRef.current.getBoundingClientRect();
                const totalScroll =
                    sectionRef.current.offsetHeight - window.innerHeight;

                if (totalScroll <= 0) return;

                const progress = Math.min(
                    1,
                    Math.max(0, -rect.top / totalScroll)
                );

                const index = Math.min(
                    outfits.length - 1,
                    Math.floor(progress * outfits.length)
                );

                setActive((previous) =>
                    previous === index ? previous : index
                );
            });
        };

        window.addEventListener("scroll", updateOutfit, {
            passive: true,
        });

        updateOutfit();

        return () => {
            window.removeEventListener("scroll", updateOutfit);
            cancelAnimationFrame(frameId);
        };
    }, []);

    const current = outfits[active];

    return (
        <section className="fashion-experience" ref={sectionRef}>
            <div className="fashion-sticky">

                <div className="fashion-topline">
                    <span>365 DAYS / THE STYLE EXPERIENCE</span>
                    <span>EST. YOUR STYLE</span>
                </div>

                <div className="fashion-heading">
                    <span className="fashion-eyebrow">
                        DISCOVER YOUR PRESENCE
                    </span>

                    <h2>
                        ONE MAN.
                        <br />
                        <span>FIVE IDENTITIES.</span>
                    </h2>
                </div>

                <div className="fashion-stage">

                    <div className="fashion-side-copy">
                        <span>THE COLLECTION</span>
                        <h3>{current.number}</h3>
                        <div className="fashion-line" />
                        <p>
                            Designed for those who define their own style.
                        </p>
                    </div>

                    <div className="fashion-model">
                        <AnimatePresence initial={false} mode="sync">

                            <motion.div
                                key={current.image}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{
                                    opacity: {
                                        duration: 0.45,
                                        ease: "easeInOut",
                                    },
                                }}
                                style={{
                                    position: "absolute",
                                    inset: 0,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                <img
                                    src={current.image}
                                    alt={`${current.name} menswear outfit`}
                                    draggable={false}
                                />
                            </motion.div>

                        </AnimatePresence>
                    </div>

                    <div className="fashion-details">
                        <span>THE LOOK</span>
                        <h3>{current.name}</h3>
                        <p>{current.subtitle}</p>

                        <div className="fashion-progress">
                            {outfits.map((outfit, index) => (
                                <span
                                    key={outfit.number}
                                    className={
                                        index <= active ? "active" : ""
                                    }
                                />
                            ))}
                        </div>

                        <small>{current.number} / 05</small>
                    </div>

                </div>

                <div className="fashion-bottom">
                    <span>SCROLL TO EXPLORE</span>
                    <span>365 DAYS — MENSWEAR</span>
                </div>

            </div>
        </section>
    );
}
