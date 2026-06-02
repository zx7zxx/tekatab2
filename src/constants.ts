import { 
  BookOpen, 
  Home, 
  Mic, 
  Settings, 
  User, 
  Star, 
  Trophy, 
  Flame, 
  ChevronLeft, 
  Volume2, 
  CheckCircle2, 
  Info,
  Heart,
  LayoutGrid,
  TrendingUp,
  Lightbulb,
  PlusCircle,
  Play,
  RotateCcw,
  MessageCircle,
  Smile,
  Utensils,
  MapPin,
  Users,
  Clock,
  GraduationCap,
  HeartPulse,
  Zap,
  Puzzle,
  Activity,
  Brain,
  LogOut,
  Palette,
  Cast,
  Video,
  Monitor
} from 'lucide-react';

export const ICONS = {
  BookOpen,
  Home,
  Mic,
  Settings,
  User,
  Star,
  Trophy,
  Flame,
  ChevronLeft,
  Volume2,
  CheckCircle2,
  Info,
  Heart,
  LayoutGrid,
  TrendingUp,
  Lightbulb,
  PlusCircle,
  Play,
  RotateCcw,
  MessageCircle,
  Smile,
  Utensils,
  MapPin,
  Users,
  Clock,
  GraduationCap,
  HeartPulse,
  Zap,
  Puzzle,
  Activity,
  Brain,
  LogOut,
  Palette,
  Cast,
  Video,
  Monitor
};

export interface Word {
  id: string;
  ar: string;
  en: string;
  emoji: string;
  age: 1 | 2 | 3;
  phonemes: string[];
  lips: string;
  lipsEn: string;
  videoUrl?: string;
}

export interface Category {
  id: string;
  ar: string;
  en: string;
  icon: keyof typeof ICONS;
  emoji: string;
  color: string;
  words: Word[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'daily_needs',
    ar: 'احتياجات يومية',
    en: 'Daily Needs',
    icon: 'HeartPulse',
    emoji: '💛',
    color: 'orange',
    words: [
      { id: 'hungry', ar: 'جوع', en: 'Hungry', emoji: '🤤', age: 1, phonemes: ['جوع'], lips: 'ضم الشفتين للأمام بقوة لتشكيل دائرة ضيقة لـ"ج" ثم استدر لـ"و" بشكل دائري بارز مع إخراج الهواء ببطء وثبات، ثم أغلق الشفتين برفق', lipsEn: 'Push lips forward strongly to form a tight circle for "j" then round for "w" prominently while slowly and steadily releasing air, then gently close lips', videoUrl: 'input_file_0.mp4' },
      { id: 'thirsty', ar: 'عطش', en: 'Thirsty', emoji: '😤', age: 1, phonemes: ['عَط', 'شان'], lips: 'افتح الحلق لـ"ع" مع سحب اللسان للخلف قليلاً، ثم ارفع منتصف اللسان بقوة لسقف الحنك لـ"ط" مع فتح الشفتين لـ"ش" بشكل واسع وإخراج هواء مسموع', lipsEn: 'Open throat for "a\' while pulling tongue back slightly, then lift middle of tongue strongly to palate for "t" while opening lips for "sh" wide and releasing audible air', videoUrl: 'input_file_1.mp4' },
      { id: 'bathroom', ar: 'حمام', en: 'Bathroom', emoji: '🛁', age: 1, phonemes: ['حَ', 'مام'], lips: 'ابدأ بـ"ح" من عمق الحلق مع فتح الفم بشكل مريح، ثم أطبق الشفتين تماماً لـ"م" وافتح لـ"ا" الطويلة ثم أطبق مرة أخرى لـ"م" النهائية', lipsEn: 'Start with "h" from deep throat with comfortably open mouth, then press lips fully for "m" and open for long "a" then press again for final "m"' },
      { id: 'water', ar: 'ماء', en: 'Water', emoji: '💧', age: 1, phonemes: ['ما', 'ء'], lips: 'أطبق الشفتين لـ"م" ثم افتحهما بشكل واسع جداً ومفاجئ لـ"ا" واختم بوقفة سريعة وحادة للحنجرة لـ"ء"', lipsEn: 'Press lips for "m" then open very wide and suddenly for "a" and end with a quick, sharp throat stop for "hamza"' },
      { id: 'eat', ar: 'اكل', en: 'Eat', emoji: '🍎', age: 1, phonemes: ['أَ', 'كُل'], lips: 'افتح الفم لـ"أ" مع خفض الفك، ثم ارجع اللسان للخلف للمس سقف الحنك لـ"ك" ثم ارفع طرف اللسان خلف الأسنان العلوية لـ"ل"', lipsEn: 'Open mouth for "a" with jaw lowered, then move tongue back to touch palate for "k" then lift tongue tip behind upper teeth for "l"', videoUrl: 'input_file_12.mp4' },
      { id: 'play', ar: 'العب', en: 'Play', emoji: '🎮', age: 1, phonemes: ['إِل', 'عَب'], lips: 'ارفع اللسان خلف الأسنان لـ"ل" ثم افتح الحلق لـ"ع" واختم بضم الشفتين بقوة لـ"ب" مع انفجار خفيف للهواء', lipsEn: 'Lift tongue behind teeth for "l" then open throat for "a\' and end by pressing lips strongly for "b" with a slight air burst' },
      { id: 'study', ar: 'ادرس', en: 'Study', emoji: '📚', age: 1, phonemes: ['أَد', 'رُس'], lips: 'افتح لـ"أ" ثم المس الأسنان العلوية بطرف اللسان لـ"د" ثم لف طرف اللسان للخلف لـ"ر" وابتسم لـ"س" مع إخراج هواء صفير', lipsEn: 'Open for "a" then touch upper teeth with tongue tip for "d" then roll tongue tip back for "r" and smile for "s" while releasing whistling air' },
      { id: 'sleep', ar: 'انام', en: 'Sleep', emoji: '😴', age: 1, phonemes: ['أَ', 'نام'], lips: 'افتح لـ"أ" ثم المس سقف الحنك باللسان لـ"ن" ثم افتح واسعاً لـ"ا" وأطبق الشفتين تماماً لـ"م"', lipsEn: 'Open for "a" then touch palate with tongue for "n" then open wide for "a" and close lips fully for "m"' },
    ]
  },
  {
    id: 'daily_routine',
    ar: 'الروتين اليومي',
    en: 'Daily Routine',
    icon: 'Clock',
    emoji: '🕐',
    color: 'green',
    words: [
      { id: 'wakeup', ar: 'أستيقظ', en: 'Wake up', emoji: '⏰', age: 1, phonemes: ['أَس', 'تَي', 'قِظ'], lips: 'افتح لـ"أ" ثم ابتسم لـ"س" والمس الأسنان لـ"ت" واختم بلسان للخلف لـ"ق" و"ظ"', lipsEn: 'Open for "a" then smile for "s" and touch teeth for "t" and end with tongue back for "q" and "th"' },
      { id: 'sleep_routine', ar: 'أنام', en: 'Sleep', emoji: '😴', age: 1, phonemes: ['أَ', 'نام'], lips: 'افتح لـ"أ" ثم المس سقف الحنك باللسان لـ"ن" ثم افتح واسعاً لـ"ا" وأطبق لـ"م"', lipsEn: 'Open for "a" then touch palate with tongue for "n" then open wide for "a" and close for "m"' },
      { id: 'bathroom_routine', ar: 'حمام', en: 'Bathroom', emoji: '🛁', age: 1, phonemes: ['حَ', 'مام'], lips: 'ابدأ بـ"ح" من عمق الحلق مع فتح الفم، ثم أطبق الشفتين تماماً لـ"م" وكررها', lipsEn: 'Start with "h" from deep throat with open mouth, then press lips fully for "m" and repeat' },
      { id: 'dressup', ar: 'ألبس', en: 'Dress up', emoji: '👕', age: 1, phonemes: ['أَل', 'بَس'], lips: 'افتح لـ"أ" ثم ارفع اللسان لـ"ل" ثم أطبق الشفتين لـ"ب" وابتسم لـ"س"', lipsEn: 'Open for "a" then lift tongue for "l" then press lips for "b" and smile for "s"' },
      { id: 'brush_teeth', ar: 'أفرّش أسناني', en: 'Brush teeth', emoji: '🦷', age: 1, phonemes: ['أُ', 'فَر', 'رِش'], lips: 'ضم لـ"أ" ثم الأسنان على الشفة لـ"ف" ثم لف اللسان لـ"ر" ودور لـ"ش"', lipsEn: 'Round for "u" then teeth on lip for "f" then roll tongue for "r" and round for "sh"' },
      { id: 'prayer', ar: 'صلاة', en: 'Prayer', emoji: '🕌', age: 1, phonemes: ['صَ', 'لاة'], lips: 'أطبق الأسنان لـ"ص" مع تدوير خفيف ثم ارفع اللسان لـ"ل" وافتح واسعاً', lipsEn: 'Press teeth for "s" with slight rounding then lift tongue for "l" and open wide' },
      { id: 'go_out', ar: 'أطلع', en: 'Go out', emoji: '🚪', age: 1, phonemes: ['أَط', 'لَع'], lips: 'افتح لـ"أ" ثم ارفع اللسان بقوة لـ"ط" ثم ارفع اللسان لـ"ل" وافتح الحلق لـ"ع"', lipsEn: 'Open for "a" then lift tongue strongly for "t" then lift tongue for "l" and open throat for "a\'' },
      { id: 'return', ar: 'أرجع', en: 'Return', emoji: '🚶', age: 1, phonemes: ['أَر', 'جَع'], lips: 'افتح لـ"أ" ثم لف اللسان لـ"ر" ثم المس سقف الحنك لـ"ج" وافتح الحلق لـ"ع"', lipsEn: 'Open for "a" then roll tongue for "r" then touch palate for "j" and open throat for "a\'' },
    ]
  },
  {
    id: 'education',
    ar: 'التعليم',
    en: 'Education',
    icon: 'GraduationCap',
    emoji: '📚',
    color: 'blue',
    words: [
      { id: 'colors', ar: 'ألوان', en: 'Colors', emoji: '🎨', age: 1, phonemes: ['أَل', 'وان'], lips: 'افتح لـ"أ" ثم ارفع اللسان لـ"ل" ثم دور الشفتين لـ"و" وافتح واسعاً لـ"ا"', lipsEn: 'Open for "a" then lift tongue for "l" then round lips for "w" and open wide for "a"' },
      { id: 'numbers', ar: 'أرقام', en: 'Numbers', emoji: '🔢', age: 1, phonemes: ['أَر', 'قام'], lips: 'افتح لـ"أ" ثم لف اللسان لـ"ر" ثم ارجع اللسان لـ"ق" وافتح واسعاً لـ"ا"', lipsEn: 'Open for "a" then roll tongue for "r" then tongue back for "q" and open wide for "a"' },
      { id: 'letters', ar: 'حروف', en: 'Letters', emoji: '🔤', age: 1, phonemes: ['حُ', 'روف'], lips: 'ابدأ بـ"ح" من الحلق ثم دور الشفتين لـ"و" ولف اللسان لـ"ر" واختم بـ"ف"', lipsEn: 'Start with throat "h" then round lips for "w" and roll tongue for "r" and end with "f"' },
      { id: 'shapes', ar: 'أشكال', en: 'Shapes', emoji: '🔷', age: 1, phonemes: ['أَش', 'كال'], lips: 'افتح لـ"أ" ثم دور الشفتين لـ"ش" ثم ارجع اللسان لـ"ك" وافتح واسعاً لـ"ا"', lipsEn: 'Open for "a" then round lips for "sh" then tongue back for "k" and open wide for "a"' },
      { id: 'questions', ar: 'أسئلة', en: 'Questions', emoji: '❓', age: 1, phonemes: ['أَس', 'ئِلة'], lips: 'افتح لـ"أ" ثم ابتسم لـ"س" ثم ارفع اللسان لـ"ل" وافتح الفم', lipsEn: 'Open for "a" then smile for "s" then lift tongue for "l" and open mouth' },
      { id: 'matching', ar: 'مطابقة', en: 'Matching', emoji: '🧩', age: 1, phonemes: ['مُ', 'طا', 'بَقة'], lips: 'أطبق الشفتين لـ"م" ثم ارفع اللسان لـ"ط" وافتح واسعاً ثم أطبق لـ"ب" واختم بـ"ق"', lipsEn: 'Press lips for "m" then lift tongue for "t" and open wide then press for "b" and end with "q"' },
      { id: 'learn', ar: 'تعلّم', en: 'Learn', emoji: '✏️', age: 1, phonemes: ['تَ', 'عَل', 'لُم'], lips: 'المس الأسنان لـ"ت" ثم افتح الحلق لـ"ع" ثم ارفع اللسان لـ"ل" وأطبق لـ"م"', lipsEn: 'Touch teeth for "t" then open throat for "a\' then lift tongue for "l" and press for "m"' },
      { id: 'quran', ar: 'قرآن', en: 'Quran', emoji: '📖', age: 1, phonemes: ['قُر', 'آن'], lips: 'ارجع اللسان لـ"ق" ثم لف اللسان لـ"ر" ثم افتح واسعاً لـ"ا" واختم بـ"ن"', lipsEn: 'Tongue back for "q" then roll tongue for "r" then open wide for "a" and end with "n"' },
    ]
  },
  {
    id: 'food',
    ar: 'الأكل',
    en: 'Food',
    icon: 'Utensils',
    emoji: '🍎',
    color: 'orange',
    words: [
      { id: 'want_eat', ar: 'أبغى أكل', en: 'I want to eat', emoji: '🍽️', age: 1, phonemes: ['أَب', 'غى', 'أَ', 'كُل'], lips: 'افتح لـ"أ" ثم أطبق الشفتين لـ"ب" ثم ارجع اللسان لـ"غ" وافتح لـ"أ" واختم بـ"ك" مع ضم الشفتين لـ"ل"', lipsEn: 'Open for "a" then press lips for "b" then tongue back for "gh" then open for "a" and end with "k" and round for "l"', videoUrl: 'input_file_11.mp4' },
      { id: 'want_drink', ar: 'أبغى أشرب', en: 'I want to drink', emoji: '🥤', age: 1, phonemes: ['أَب', 'غى', 'أَش', 'رَب'], lips: 'أطبق الشفتين لـ"ب" ثم افتح لـ"أ" ثم دور الشفتين لـ"ش" ولف اللسان لـ"ر" وأطبق لـ"ب"', lipsEn: 'Press lips for "b" then open for "a" then round lips for "sh" and roll tongue for "r" and press for "b"' },
      { id: 'breakfast', ar: 'فطور', en: 'Breakfast', emoji: '🍳', age: 1, phonemes: ['فُ', 'طور'], lips: 'ضع الأسنان العلوية على الشفة السفلية لـ"ف" ثم ارفع اللسان لـ"ط" ودور لـ"و" ولف اللسان لـ"ر"', lipsEn: 'Upper teeth on lower lip for "f" then lift tongue for "t" and round for "w" and roll tongue for "r"', videoUrl: 'input_file_8.mp4' },
      { id: 'lunch', ar: 'غداء', en: 'Lunch', emoji: '🍲', age: 1, phonemes: ['غَ', 'داء'], lips: 'ارجع اللسان للخلف لـ"غ" ثم افتح الفم لـ"د" ثم افتح واسعاً لـ"ا" واختم بوقفة الحنجرة لـ"ء"', lipsEn: 'Tongue back for "gh" then open mouth for "d" then open wide for "a" and end with throat stop', videoUrl: 'input_file_2.mp4' },
      { id: 'dinner', ar: 'عشاء', en: 'Dinner', emoji: '🥗', age: 1, phonemes: ['عَ', 'شاء'], lips: 'افتح الحلق لـ"ع" ثم دور الشفتين لـ"ش" وافتح واسعاً لـ"ا" واختم بوقفة سريعة لـ"ء"', lipsEn: 'Open throat for "a\' then round lips for "sh" then open wide for "a" and end with quick stop', videoUrl: 'input_file_9.mp4' },
      { id: 'sweets', ar: 'حلويات', en: 'Sweets', emoji: '🍬', age: 1, phonemes: ['حَ', 'لا', 'وِيات'], lips: 'ابدأ بـ"ح" من الحلق ثم افتح لـ"ل" ثم دور لـ"و" وابتسم لـ"ي" وافتح لـ"ا" والمس لـ"ت"', lipsEn: 'Start with throat "h" then open for "l" then round for "w" and smile for "y" and open for "a" and touch for "t"' },
    ]
  },
  {
    id: 'feelings',
    ar: 'المشاعر',
    en: 'Feelings',
    icon: 'Smile',
    emoji: '😊',
    color: 'pink',
    words: [
      { id: 'happy', ar: 'فرحان', en: 'Happy', emoji: '😄', age: 1, phonemes: ['فَر', 'حان'], lips: 'الأسنان على الشفة لـ"ف" ثم لف اللسان لـ"ر" ثم افتح الحلق لـ"ح" وافتح واسعاً', lipsEn: 'Teeth on lip for "f" then roll tongue for "r" then open throat for "h" and open wide' },
      { id: 'sad', ar: 'زعلان', en: 'Sad', emoji: '😢', age: 1, phonemes: ['زَع', 'لان'], lips: 'أطبق الأسنان لـ"ز" ثم افتح الحلق لـ"ع" ثم ارفع اللسان لـ"ل" وافتح واسعاً', lipsEn: 'Press teeth for "z" then open throat for "a\' then lift tongue for "l" and open wide' },
      { id: 'scared', ar: 'خايف', en: 'Scared', emoji: '😨', age: 1, phonemes: ['خا', 'ئِف'], lips: 'ارجع اللسان لـ"خ" وافتح واسعاً لـ"ا" ثم ابتسم لـ"ي" واختم بـ"ف"', lipsEn: 'Tongue back for "kh" and open wide for "a" then smile for "y" and end with "f"' },
      { id: 'tired', ar: 'تعبان', en: 'Tired', emoji: '😔', age: 1, phonemes: ['تَع', 'بان'], lips: 'المس الأسنان لـ"ت" ثم افتح الحلق لـ"ع" ثم أطبق الشفتين لـ"ب" وافتح واسعاً', lipsEn: 'Touch teeth for "t" then open throat for "a\' then press lips for "b" and open wide' },
      { id: 'angry', ar: 'معصب', en: 'Angry', emoji: '😤', age: 1, phonemes: ['مُ', 'عَص', 'صِب'], lips: 'أطبق الشفتين لـ"م" ثم افتح الحلق لـ"ع" ثم أطبق الأسنان لـ"ص" وأطبق لـ"ب"', lipsEn: 'Press lips for "m" then open throat for "a\' then press teeth for "s" and press for "b"' },
      { id: 'comfortable', ar: 'مرتاح', en: 'Comfortable', emoji: '😌', age: 1, phonemes: ['مُر', 'تاح'], lips: 'أطبق الشفتين لـ"م" ثم لف اللسان لـ"ر" ثم المس الأسنان لـ"ت" وافتح الحلق لـ"ح"', lipsEn: 'Press lips for "m" then roll tongue for "r" then touch teeth for "t" and open throat for "h"' },
    ]
  },
  {
    id: 'communication',
    ar: 'التواصل',
    en: 'Communication',
    icon: 'Mic',
    emoji: '🎤',
    color: 'teal',
    words: [
      { id: 'yes', ar: 'نعم', en: 'Yes', emoji: '✅', age: 1, phonemes: ['نَ', 'عَم'], lips: 'المس سقف الحنك باللسان لـ"ن" ثم افتح الحلق لـ"ع" وأطبق الشفتين لـ"م"', lipsEn: 'Touch palate with tongue for "n" then open throat for "a\' and press lips for "m"' },
      { id: 'no', ar: 'لا', en: 'No', emoji: '❌', age: 1, phonemes: ['لا'], lips: 'ارفع اللسان لسقف الحنك لـ"ل" ثم افتح الفم بشكل واسع جداً لـ"ا"', lipsEn: 'Lift tongue to palate for "l" then open mouth very wide for "a"' },
      { id: 'want', ar: 'أبغى', en: 'I want', emoji: '🙋', age: 1, phonemes: ['أَب', 'غى'], lips: 'افتح لـ"أ" ثم أطبق الشفتين لـ"ب" ثم ارجع اللسان للخلف لـ"غ" وافتح واسعاً', lipsEn: 'Open for "a" then press lips for "b" then tongue back for "gh" and open wide' },
      { id: 'dont_want', ar: 'ما أبغى', en: 'I dont want', emoji: '🙅', age: 1, phonemes: ['ما', 'أَب', 'غى'], lips: 'أطبق الشفتين لـ"م" وافتح واسعاً ثم أطبق لـ"ب" وارجع اللسان لـ"غ"', lipsEn: 'Press lips for "m" and open wide then press for "b" and tongue back for "gh"' },
      { id: 'finished', ar: 'خلصت', en: 'Finished', emoji: '🌅', age: 1, phonemes: ['خَ', 'لَصت'], lips: 'ارجع اللسان لـ"خ" ثم ارفع اللسان لـ"ل" ثم أطبق الأسنان لـ"ص" والمس لـ"ت"', lipsEn: 'Tongue back for "kh" then lift tongue for "l" then press teeth for "s" and touch for "t"' },
      { id: 'help_me', ar: 'ساعدني', en: 'Help me', emoji: '🤲', age: 1, phonemes: ['سا', 'عِد', 'ني'], lips: 'ابتسم لـ"س" وافتح واسعاً ثم افتح الحلق لـ"ع" والمس لـ"ن" وابتسم لـ"ي"', lipsEn: 'Smile for "s" and open wide then open throat for "a\' and touch for "n" and smile for "y"' },
    ]
  },
  {
    id: 'places',
    ar: 'الأماكن',
    en: 'Places',
    icon: 'MapPin',
    emoji: '🏠',
    color: 'rose',
    words: [
      { id: 'home', ar: 'بيت', en: 'Home', emoji: '🏡', age: 1, phonemes: ['بَيت'], lips: 'أطبق الشفتين بقوة لـ"ب" ثم ابتسم لـ"ي" والمس الأسنان باللسان لـ"ت"', lipsEn: 'Press lips strongly for "b" then smile for "y" and touch teeth with tongue for "t"' },
      { id: 'school', ar: 'مدرسة', en: 'School', emoji: '🏫', age: 1, phonemes: ['مَد', 'رَ', 'سة'], lips: 'أطبق الشفتين لـ"م" والمس الأسنان لـ"د" ثم لف اللسان لـ"ر" وابتسم لـ"س"', lipsEn: 'Press lips for "m" and touch teeth for "d" then roll tongue for "r" and smile for "s"' },
      { id: 'garden', ar: 'حديقة', en: 'Garden', emoji: '🌳', age: 1, phonemes: ['حَ', 'دي', 'قة'], lips: 'افتح الحلق لـ"ح" والمس الأسنان لـ"د" وابتسم لـ"ي" واختم بلسان للخلف لـ"ق"', lipsEn: 'Open throat for "h" and touch teeth for "d" and smile for "y" and end with tongue back for "q"' },
      { id: 'mosque', ar: 'مسجد', en: 'Mosque', emoji: '🕌', age: 1, phonemes: ['مَس', 'جِد'], lips: 'أطبق الشفتين لـ"م" وابتسم لـ"س" ثم ارفع اللسان لـ"ج" والمس الأسنان لـ"د"', lipsEn: 'Press lips for "m" and smile for "s" then lift tongue for "j" and touch teeth for "d"' },
      { id: 'hospital', ar: 'مستشفى', en: 'Hospital', emoji: '🏥', age: 1, phonemes: ['مُس', 'تَش', 'فى'], lips: 'أطبق الشفتين لـ"م" وابتسم لـ"س" والمس لـ"ت" ودور لـ"ش" واختم بـ"ف"', lipsEn: 'Press lips for "m" and smile for "s" and touch for "t" and round for "sh" and end with "f"' },
    ]
  },
  {
    id: 'family',
    ar: 'العائلة',
    en: 'Family',
    icon: 'Users',
    emoji: '👨‍👩‍👧‍👦',
    color: 'purple',
    words: [
      { id: 'mama', ar: 'ماما', en: 'Mama', emoji: '👩', age: 1, phonemes: ['ما', 'ما'], lips: 'أطبق الشفتين تماماً وبقوة لـ"م" ثم افتحهما واسعاً جداً لـ"ا" وكرر العملية مرتين بوضوح وبطء', lipsEn: 'Press lips fully and strongly for "m" then open very wide for "a" and repeat twice clearly and slowly', videoUrl: 'input_file_10.mp4' },
      { id: 'papa', ar: 'بابا', en: 'Papa', emoji: '👨', age: 1, phonemes: ['با', 'با'], lips: 'أطبق الشفتين بقوة وانفجار لـ"ب" ثم افتحهما واسعاً جداً لـ"ا" وكرر العملية مرتين بوضوح', lipsEn: 'Press lips strongly with a burst for "b" then open very wide for "a" and repeat twice clearly', videoUrl: 'input_file_10.mp4' },
      { id: 'brother', ar: 'أخي', en: 'Brother', emoji: '👦', age: 1, phonemes: ['أَ', 'خي'], lips: 'افتح الفم لـ"أ" ثم ارجع اللسان للخلف لـ"خ" مع احتكاك الهواء، واختم بابتسامة عريضة لـ"ي"', lipsEn: 'Open mouth for "a" then move tongue back for "kh" with air friction, and end with a wide smile for "y"', videoUrl: 'input_file_4.mp4' },
      { id: 'sister', ar: 'أختي', en: 'Sister', emoji: '👧', age: 1, phonemes: ['أُخ', 'تي'], lips: 'ضم الشفتين لـ"أ" ثم ارجع اللسان لـ"خ" والمس الأسنان لـ"ت" واختم بابتسامة عريضة لـ"ي"', lipsEn: 'Round lips for "u" then move tongue back for "kh" and touch teeth for "t" and end with a wide smile for "y"', videoUrl: 'input_file_5.mp4' },
      { id: 'grandpa', ar: 'جدي', en: 'Grandpa', emoji: '👴', age: 1, phonemes: ['جَد', 'دي'], lips: 'ارفع اللسان لسقف الحنك لـ"ج" ثم افتح لـ"د" والمس الأسنان واختم بابتسامة لـ"ي"', lipsEn: 'Lift tongue to palate for "j" then open for "d" and touch teeth and end with a smile for "y"', videoUrl: 'input_file_7.mp4' },
    ]
  },
  {
    id: 'colors_category',
    ar: 'الألوان',
    en: 'Colors',
    icon: 'Palette',
    emoji: '🎨',
    color: 'teal',
    words: [
      { id: 'white', ar: 'أبيض', en: 'White', emoji: '⚪', age: 1, phonemes: ['أَب', 'يَض'], lips: 'افتح لـ"أ" ثم أطبق الشفتين لـ"ب" ثم ابتسم لـ"ي" واختم بلسان عريض لـ"ض"', lipsEn: 'Open for "a" then press lips for "b" then smile for "y" and end with broad tongue for "d"' },
      { id: 'green', ar: 'أخضر', en: 'Green', emoji: '🟢', age: 1, phonemes: ['أَخ', 'ضَر'], lips: 'افتح لـ"أ" ثم ارجع اللسان لـ"خ" وافتح لـ"ض" ولف اللسان لـ"ر"', lipsEn: 'Open for "a" then tongue back for "kh" and open for "d" and roll tongue for "r"' },
      { id: 'blue', ar: 'أزرق', en: 'Blue', emoji: '🔵', age: 1, phonemes: ['أَز', 'رَق'], lips: 'افتح لـ"أ" ثم أطبق الأسنان لـ"ز" ثم لف اللسان لـ"ر" وارجع لـ"ق"', lipsEn: 'Open for "a" then press teeth for "z" then roll tongue for "r" and back for "q"' },
      { id: 'yellow', ar: 'أصفر', en: 'Yellow', emoji: '🟡', age: 1, phonemes: ['أَص', 'فَر'], lips: 'افتح لـ"أ" ثم أطبق الأسنان لـ"ص" وضع الأسنان على الشفة لـ"ف" ولف لـ"ر"', lipsEn: 'Open for "a" then press teeth for "s" and teeth on lip for "f" and roll for "r"' },
      { id: 'red', ar: 'أحمر', en: 'Red', emoji: '🔴', age: 1, phonemes: ['أَح', 'مَر'], lips: 'افتح لـ"أ" وافتح الحلق لـ"ح" ثم أطبق الشفتين لـ"م" ولف اللسان لـ"ر"', lipsEn: 'Open for "a" and open throat for "h" then press lips for "m" and roll tongue for "r"' },
      { id: 'all_colors', ar: 'جميع الألوان', en: 'All Colors', emoji: '🌈', age: 1, phonemes: ['جَ', 'ميع', 'الأَل', 'وان'], lips: 'المس الحنك لـ"ج" وأطبق لـ"م" ثم ارفع اللسان لـ"ل" ودور الشفتين لـ"و"', lipsEn: 'Touch palate for "j" and press for "m" then lift tongue for "l" and round lips for "w"' },
    ]
  }
];

export const TIPS = [
  { icon: 'Zap', ar: { t: 'التكرار المنتظم', b: 'خصص 15-20 دقيقة يومياً للتدريب. الاتساق أهم من المدة الطويلة.' }, en: { t: 'Daily Practice', b: 'Dedicate 15-20 minutes daily. Consistency matters more than duration.' }, color: '#3BBFEF' },
  { icon: 'Trophy', ar: { t: 'احتفل بكل نجاح', b: 'احتفل بكل كلمة جديدة مهما صغرت. التعزيز الإيجابي يُحفز الطفل.' }, en: { t: 'Celebrate Every Win', b: 'Celebrate every new word no matter how small. Positive reinforcement motivates children.' }, color: '#F59E0B' },
  { icon: 'Smile', ar: { t: 'تمارين الشفاه', b: 'قبل الجلسة قوموا معاً بتمارين: ابتسامة، تجعيد، نفخ، ثم تقبيل.' }, en: { t: 'Lip Exercises', b: 'Before sessions practice together: smile, pucker, blow, then kiss movements.' }, color: '#FF7058' },
];
