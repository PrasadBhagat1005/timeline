import { useState, useRef, useEffect } from 'react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays, isToday, subDays, startOfWeek as getStartOfWeek } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import useDateStore from '../store/useDateStore';

export default function SlothDatePicker() {
    const { currentDate, setDate } = useDateStore();
    const [isOpen, setIsOpen] = useState(false);
    const [viewDate, setViewDate] = useState(currentDate);
    const dropdownRef = useRef(null);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Sync viewDate when global currentDate changes externally
    useEffect(() => {
        setViewDate(currentDate);
    }, [currentDate]);

    const nextMonth = () => setViewDate(addMonths(viewDate, 1));
    const prevMonth = () => setViewDate(subMonths(viewDate, 1));

    const onDateClick = (day) => {
        setDate(day);
        setIsOpen(false);
    };

    // Preset quick-select options (inspired by SlothUI reference)
    const presets = [
        { label: 'Today', action: () => { setDate(new Date()); setIsOpen(false); } },
        { label: 'Yesterday', action: () => { setDate(subDays(new Date(), 1)); setIsOpen(false); } },
        { label: 'Last Week', action: () => { setDate(subDays(new Date(), 7)); setIsOpen(false); } },
        { label: 'This Month', action: () => { setDate(startOfMonth(new Date())); setIsOpen(false); } },
    ];

    // Generate Calendar Grid
    const monthStart = startOfMonth(viewDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDate;

    while (day <= endDate) {
        for (let i = 0; i < 7; i++) {
            const formattedDate = format(day, 'd');
            const cloneDay = day;
            const isSelected = isSameDay(day, currentDate);
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isDayToday = isToday(day);

            days.push(
                <button
                    key={day.toString()}
                    onClick={() => onDateClick(cloneDay)}
                    className={`
                        w-9 h-9 flex items-center justify-center rounded-full text-sm transition-all duration-200 font-medium
                        ${!isCurrentMonth ? 'text-muted-foreground/30 hover:text-foreground/50' : ''}
                        ${isCurrentMonth && !isSelected && !isDayToday ? 'text-foreground hover:bg-accent hover:text-accent-foreground' : ''}
                        ${isDayToday && !isSelected ? 'text-primary ring-2 ring-primary/20 bg-primary/5 font-bold' : ''}
                        ${isSelected ? 'bg-primary text-primary-foreground shadow-md scale-105 font-bold' : ''}
                    `}
                >
                    {formattedDate}
                </button>
            );
            day = addDays(day, 1);
        }
        rows.push(
            <div className="grid grid-cols-7 gap-1 w-full" key={day.toString()}>
                {days}
            </div>
        );
        days = [];
    }

    const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    return (
        <div className="relative" ref={dropdownRef}>
            {/* The SlothUI Trigger Pill */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center gap-2.5 px-4 py-2 rounded-full border shadow-sm transition-all duration-300 font-semibold text-sm ${isOpen ? 'bg-primary text-primary-foreground border-primary ring-4 ring-primary/20' : 'bg-card border-border hover:border-primary/50 hover:shadow-md text-foreground'}`}
            >
                <CalendarIcon className={`w-4 h-4 ${isOpen ? 'text-primary-foreground/80' : 'text-primary'}`} />
                <span>{format(currentDate, 'MMM d, yyyy')}</span>
            </button>

            {/* The SlothUI Custom Dropdown with Preset Sidebar */}
            {isOpen && (
                <div className="absolute top-12 left-0 z-50 bg-card/95 backdrop-blur-xl border border-border/60 shadow-2xl rounded-[1.5rem] w-[420px] animate-in fade-in slide-in-from-top-2 duration-300 flex overflow-hidden">

                    {/* Left Sidebar: Presets */}
                    <div className="w-[120px] border-r border-border/50 p-3 flex flex-col gap-1 bg-accent/20 shrink-0">
                        <div className="flex items-center gap-1.5 px-2 mb-2">
                            <CalendarIcon className="w-3.5 h-3.5 text-primary" />
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Select Date</span>
                        </div>
                        {presets.map(preset => {
                            const isActive = preset.label === 'Today' && isToday(currentDate);
                            return (
                                <button
                                    key={preset.label}
                                    onClick={preset.action}
                                    className={`text-left px-3 py-2 rounded-lg text-xs font-semibold transition-all ${isActive
                                            ? 'bg-primary/10 text-primary border border-primary/30'
                                            : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                        }`}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Right Side: Calendar */}
                    <div className="flex-1 p-4">
                        {/* Month Header */}
                        <div className="flex justify-between items-center mb-4 px-1">
                            <button onClick={prevMonth} className="p-1.5 rounded-full hover:bg-accent text-muted-foreground transition-colors hover:text-foreground">
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <h2 className="text-base font-bold text-foreground tracking-tight">
                                {format(viewDate, 'MMMM yyyy')}
                            </h2>
                            <button onClick={nextMonth} className="p-1.5 rounded-full hover:bg-accent text-muted-foreground transition-colors hover:text-foreground">
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Weekday Legend */}
                        <div className="grid grid-cols-7 gap-1 mb-2">
                            {weekDays.map(wd => (
                                <div key={wd} className="text-center text-[11px] font-bold text-muted-foreground/70 uppercase tracking-wider">
                                    {wd}
                                </div>
                            ))}
                        </div>

                        {/* Date Matrix */}
                        <div className="flex flex-col gap-1">
                            {rows}
                        </div>

                        {/* Jump to Today */}
                        <div className="mt-3 pt-3 border-t border-border/50 flex justify-center">
                            <button
                                onClick={() => {
                                    setDate(new Date());
                                    setIsOpen(false);
                                }}
                                className="text-xs font-bold text-primary hover:text-primary/80 transition-colors bg-primary/10 px-4 py-1.5 rounded-full hover:bg-primary/20"
                            >
                                Jump to Today
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
