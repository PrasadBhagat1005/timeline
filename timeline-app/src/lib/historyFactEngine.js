/**
 * A utility mock engine to return parallel historical events based on a given year.
 * Used for the 'Parallel Universe' Education module to provide context in Art, Science, and Politics.
 */

const historicalEras = [
    {
        start: 1900,
        end: 1920,
        art: "The rise of Cubism led by Pablo Picasso and Georges Braque challenges traditional perspectives.",
        science: "Albert Einstein publishes the General Theory of Relativity, reshaping physics.",
        politics: "World War I ravages Europe, leading to the fall of major empires."
    },
    {
        start: 1921,
        end: 1940,
        art: "The Harlem Renaissance brings Black American culture, jazz, and literature to the global stage.",
        science: "Alexander Fleming discovers Penicillin, revolutionizing modern medicine.",
        politics: "The Great Depression causes worldwide economic hardship and political instability."
    },
    {
        start: 1941,
        end: 1960,
        art: "Abstract Expressionism emerges in New York, with artists like Jackson Pollock pouring paint onto canvases.",
        science: "The first polio vaccine is developed by Jonas Salk, saving millions of lives.",
        politics: "The Cold War begins, dividing the world into Western and Eastern blocs."
    },
    {
        start: 1961,
        end: 1980,
        art: "Pop Art becomes a global phenomenon, led by Andy Warhol's mechanical reproductions of consumer goods.",
        science: "Apollo 11 lands safely on the moon; Neil Armstrong takes the first human steps on the lunar surface.",
        politics: "The Civil Rights Movement achieves major legislative victories in the United States."
    },
    {
        start: 1981,
        end: 2000,
        art: "Hip-hop culture moves from the Bronx to global mainstream dominance, influencing music and fashion.",
        science: "The World Wide Web is invented by Tim Berners-Lee, connecting the globe.",
        politics: "The Berlin Wall falls, leading to the reunification of Germany and the end of the Cold War."
    },
    {
        start: 2001,
        end: 2020,
        art: "Digital art and streaming services completely disrupt traditional media distribution.",
        science: "CRISPR-Cas9 gene-editing technology is developed, allowing precise DNA modification.",
        politics: "The Global Financial Crisis of 2008 reshapes international economic regulations."
    },
    {
        start: 2021,
        end: 2100, // Covers modern day
        art: "AI-generated art and virtual reality experiences begin to augment traditional creative mediums.",
        science: "The James Webb Space Telescope launches, capturing unprecedented images of the early universe.",
        politics: "Global efforts accelerate to combat climate change, with massive transitions to renewable energy."
    }
];

// Fallback for dates outside our hardcoded eras
const genericFallback = {
    art: "Divergent artistic movements reflect local cultural shifts.",
    science: "Incremental technological advancements are made in mathematics and physics.",
    politics: "Regional power struggles shape early global trade routes."
};

/**
 * Returns 3 contemporaneous events (Art, Science, Politics) that occurred around the same time as the given date.
 */
export function getParallelEvents(dateString) {
    if (!dateString) return genericFallback;

    const year = new Date(dateString).getFullYear();
    if (isNaN(year)) return genericFallback;

    const era = historicalEras.find(e => year >= e.start && year <= e.end);

    return era || genericFallback;
}
