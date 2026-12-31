import { AlarmClock, Apple, Archive, ArrowRight, ArrowUp, Ban, Bed, Bell, Bike, Bold, BookOpen, Brain, Briefcase, Brush, CalendarDays, CalendarRange, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, Circle, CircleMinus, Clock, Coffee, Columns3, Compass, Copy, Download, Dumbbell, Ellipsis, Eye, EyeOff, Flag, Footprints, Globe, GripVertical, Guitar, Heading2, Heart, House, Image, Inbox, Italic, Leaf, Lightbulb, Link, List, ListChecks, ListOrdered, Lock, Mail, Mic, Minus, Moon, Music, NotebookPen, Pause, Pencil, Phone, PiggyBank, Pill, Pin, Play, Plus, Quote, Repeat, RotateCcw, Salad, Search, Settings, ShowerHead, SlidersHorizontal, Smile, Sparkle, Square, Star, Sun, Sunrise, Tag, Timer, Trash2, Undo2, Upload, User, Users, Wallet, Wind, X } from "lucide";

type Node = [string, Record<string, string | number | undefined>];
const p = (...d: string[]): Node[] => d.map((x) => ["path", { d: x }]);
/** Drawn after the video, where Lucide has no equal or looks different. */
const OWN: Record<string, Node[]> = {
  message: p("M4 5h16v11H9.5L5.5 19.5V16H4z"),
  today: p("M4 6h16v14H4z", "M8 3.5V8", "M16 3.5V8", "M4 11h16"),
  bars: p("M4 4.5V20h16.5v-2.6", "M9 6v10", "M13 9.5V16", "M17 13v3"),
  todo: [...p("M4 6h16", "M4 12h16", "M4 18h9"), ["circle", { cx: 18, cy: 18, r: 2.1 }]],
  target: [["circle", { cx: 12, cy: 12, r: 8.6 }], ["circle", { cx: 12, cy: 12, r: 3.6 }]],
  journal: p("M6.5 3.5h11v17h-11z", "M9.8 8.4h4.4", "M9.8 12h4.4"),
  glass: p("M6 3.5h12l-1.6 17H7.6z", "M6.7 10h10.6"),
  dumbbell: p("M3 10v4", "M6.2 7.5v9", "M6.2 12h11.6", "M17.8 7.5v9", "M21 10v4"),
  lotus: p("M12 5c2.6 2.8 3.4 6 0 10.4C8.6 11 9.4 7.8 12 5z", "M3 12.2c.6 4.6 4 7 9 7s8.4-2.4 9-7c-2.8 0-5 .800-6.6 2.6", "M3 12.2c2.8 0 5 .800 6.6 2.6"),
  book: p("M3.5 5h7v14h-7z", "M13.5 5h7v14h-7z", "M10.5 5h3v15.5", "M13.5 19h-3"),
  tablet: [["circle", { cx: 12, cy: 12, r: 8.5 }], ["path", { d: "M3.5 12h17" }]],
};
const ALL = { ...OWN, alarm: AlarmClock, apple: Apple, archive: Archive, right: ArrowRight, up: ArrowUp, ban: Ban, bed: Bed, bell: Bell, bike: Bike, bold: Bold, open: BookOpen, brain: Brain, briefcase: Briefcase, brush: Brush, calendar: CalendarDays, range: CalendarRange, camera: Camera, check: Check, down: ChevronDown, prev: ChevronLeft, next: ChevronRight, circle: Circle, minusround: CircleMinus, clock: Clock, coffee: Coffee, board: Columns3, compass: Compass, copy: Copy, download: Download, weights: Dumbbell, more: Ellipsis, eye: Eye, eyeoff: EyeOff, flag: Flag, walk: Footprints, globe: Globe, grip: GripVertical, guitar: Guitar, heading: Heading2, heart: Heart, home: House, image: Image, inbox: Inbox, italic: Italic, leaf: Leaf, idea: Lightbulb, link: Link, list: List, checklist: ListChecks, ordered: ListOrdered, lock: Lock, mail: Mail, mic: Mic, minus: Minus, moon: Moon, music: Music, write: NotebookPen, pause: Pause, pencil: Pencil, phone: Phone, piggy: PiggyBank, pill: Pill, pin: Pin, play: Play, plus: Plus, quote: Quote, repeat: Repeat, restore: RotateCcw, salad: Salad, search: Search, gear: Settings, shower: ShowerHead, sliders: SlidersHorizontal, smile: Smile, spark: Sparkle, square: Square, star: Star, sun: Sun, sunrise: Sunrise, tag: Tag, timer: Timer, trash: Trash2, undo: Undo2, upload: Upload, user: User, users: Users, wallet: Wallet, wind: Wind, x: X } as unknown as Record<string, Node[]>;
export const icon = (name: string): Node[] => ALL[name] ?? ALL.circle!;
/** What can be chosen for a habit. */
export const HABIT_ICONS = ["circle", "glass", "dumbbell", "lotus", "book", "globe", "camera", "piggy", "ban", "pill", "tablet", "walk", "bike", "heart", "brain", "moon", "bed", "sun", "sunrise", "coffee", "salad", "apple", "leaf", "wind", "shower", "write", "music", "guitar", "brush", "phone", "mail", "users", "home", "briefcase", "wallet", "smile", "alarm", "timer", "star", "spark"];
