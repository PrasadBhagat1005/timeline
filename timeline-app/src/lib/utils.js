import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

/**
 * Converts a "HH:MM" string into the percentage of the day passed.
 * e.g., "06:00" -> 25%, "12:00" -> 50%
 */
export function timeToPercent(timeString) {
    if (!timeString) return 0;
    const [hours, minutes] = timeString.split(':').map(Number);
    const totalMinutes = (hours * 60) + (minutes || 0);
    const percent = (totalMinutes / 1440) * 100;
    return percent;
}

/**
 * Calculates start percentage offset and width percentage duration based on two HH:MM strings.
 */
export function getTimelineBarStyles(startTime, endTime) {
    if (!startTime || !endTime) return { left: '0%', width: '0%', display: 'none' };

    const startPct = timeToPercent(startTime);
    const endPct = timeToPercent(endTime);
    const widthPct = Math.max(0, endPct - startPct); // ensure no negative widths

    return {
        left: `${startPct}%`,
        width: `${widthPct}%`,
    };
}


