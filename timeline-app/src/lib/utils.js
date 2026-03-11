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

const TOTAL_HOURS = 24;
const PX_PER_HOUR = 80; // matches fixed column width in TimelineScreen
export const GRID_WIDTH_PX = TOTAL_HOURS * PX_PER_HOUR; // 1920

/**
 * Converts "HH:MM" to a pixel offset within the 1920px grid.
 */
export function timeToPixel(timeString) {
    if (!timeString) return 0;
    const [hours, minutes] = timeString.split(':').map(Number);
    const totalMinutes = (hours * 60) + (minutes || 0);
    return (totalMinutes / 1440) * GRID_WIDTH_PX;
}

/**
 * Calculates start percentage offset and width percentage duration based on two HH:MM strings.
 * Now returns pixel values that align with the fixed 1920px grid.
 */
export function getTimelineBarStyles(startTime, endTime) {
    if (!startTime || !endTime) return { display: 'none' };
    const left = timeToPixel(startTime);
    const right = timeToPixel(endTime);
    const width = Math.max(4, right - left);
    return { left, width };
}


