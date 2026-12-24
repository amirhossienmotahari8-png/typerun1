import {
  CarSpec,
  DifficultyId,
  DifficultySpec,
  PaintColor,
  RacePassage,
  RimSpec,
  RivalProfile,
  TrackSpec,
} from "./types";

export const PAINT_COLORS: PaintColor[] = [
  {
    id: "ruby",
    name: "قرمز یاقوتی",
    hex: "#DC2626",
    highlight: "#FCA5A5",
    dark: "#7F1D1D",
    price: 0,
  },
  {
    id: "pearl",
    name: "سفید مرواریدی",
    hex: "#E2E8F0",
    highlight: "#FFFFFF",
    dark: "#64748B",
    price: 0,
  },
  {
    id: "amber",
    name: "نارنجی طلوع",
    hex: "#EA580C",
    highlight: "#FDBA74",
    dark: "#7C2D12",
    price: 350,
  },
  {
    id: "gold",
    name: "زرد مسابقه‌ای",
    hex: "#EAB308",
    highlight: "#FEF08A",
    dark: "#713F12",
    price: 450,
  },
  {
    id: "gulf",
    name: "آبی خلیج",
    hex: "#0284C7",
    highlight: "#7DD3FC",
    dark: "#0C4A6E",
    price: 550,
  },
  {
    id: "emerald",
    name: "سبز زمردی",
    hex: "#059669",
    highlight: "#6EE7B7",
    dark: "#064E3B",
    price: 650,
  },
  {
    id: "titanium",
    name: "خاکستری تیتانیوم",
    hex: "#475569",
    highlight: "#CBD5E1",
    dark: "#1E293B",
    price: 750,
  },
  {
    id: "obsidian",
    name: "مشکی مات",
    hex: "#1E2028",
    highlight: "#525866",
    dark: "#090A0E",
    price: 900,
  },
];

export const RIM_SPECS: RimSpec[] = [
  {
    id: "sport5",
    name: "پنج‌پره اسپرت",
    description: "رینگ سبک‌وزن کلاسیک خیابانی",
    price: 0,
    spokes: 5,
  },
  {
    id: "turbine",
    name: "توربین مدرن",
    description: "طراحی پره‌های کج برای خنک‌کاری ترمز",
    price: 400,
    spokes: 8,
  },
  {
    id: "honeycomb",
    name: "لانه‌زنبوری GT",
    description: "استحکام بالا برای مسابقات طولانی",
    price: 750,
    spokes: 10,
  },
  {
    id: "carbon",
    name: "کربن مسابقه‌ای",
    description: "بسیار سبک با رگه‌های طلایی مرکز رینگ",
    price: 1200,
    spokes: 6,
  },
  {
    id: "chrome",
    name: "کروم لوکس",
    description: "درخشش آینه‌ای چشم‌گیر در بزرگراه‌های شبانه",
    price: 1800,
    spokes: 12,
  },
];

export const CAR_SPECS: CarSpec[] = [
  {
    id: "saba-turbo",
    name: "تندر شهری توربو",
    subtitle: "هاچ‌بک چابک خیابانی",
    bodyStyle: "hatchback",
    price: 0,
    minWpm: 0,
    maxSpeed: 215,
    acceleration: 38,
    handling: 55,
    defaultPaintId: "pearl",
    defaultRimId: "sport5",
    description:
      "خودروی شروع رایگان با تعادل عالی برای یادگیری ریتم تایپ فارسی و ورود به دنیای مسابقات.",
    badgeColor: "#94A3B8",
  },
  {
    id: "pars-elx",
    name: "پارس ELX اسپرت",
    subtitle: "سدان کلاسیک تقویتی",
    bodyStyle: "sedan",
    price: 1200,
    minWpm: 20,
    maxSpeed: 242,
    acceleration: 50,
    handling: 62,
    defaultPaintId: "titanium",
    defaultRimId: "turbine",
    description:
      "سدان محبوب جاده‌های ایران با گیربکس دست‌چین و شتاب‌گیری نرم در کلمات طولانی.",
    badgeColor: "#38BDF8",
  },
  {
    id: "soren-rc",
    name: "سورن RC کوپه",
    subtitle: "کوپه توربوشارژ خیابانی",
    bodyStyle: "coupe",
    price: 3000,
    minWpm: 30,
    maxSpeed: 268,
    acceleration: 64,
    handling: 70,
    defaultPaintId: "ruby",
    defaultRimId: "honeycomb",
    description:
      "بدنه آیرودینامیک دودر با پاسخ فوری موتور به هر ضربه درست روی کیبورد.",
    badgeColor: "#F97316",
  },
  {
    id: "dena-gt",
    name: "دنا پلاس GT",
    subtitle: "ماسِل‌کار پهن‌پیکر",
    bodyStyle: "muscle",
    price: 6200,
    minWpm: 40,
    maxSpeed: 294,
    acceleration: 76,
    handling: 78,
    defaultPaintId: "amber",
    defaultRimId: "carbon",
    description:
      "نیروی توربوی سنگین برای سبقت‌های ناگهانی در بزرگراه‌ها با کنترل دقیق هنگام خطا.",
    badgeColor: "#F59E0B",
  },
  {
    id: "tara-rs",
    name: "آریا سوپر اسپرت",
    subtitle: "گرندتورر حرفه‌ای",
    bodyStyle: "supercar",
    price: 11500,
    minWpm: 50,
    maxSpeed: 322,
    acceleration: 86,
    handling: 88,
    defaultPaintId: "gulf",
    defaultRimId: "carbon",
    description:
      "مهندسی دقیق پیست با باله عقب فعال و شتاب انفجاری برای تایپیست‌های سرعتی.",
    badgeColor: "#06B6D4",
  },
  {
    id: "simorgh-hyper",
    name: "سیمرغ هایپرکار",
    subtitle: "افسانه سرعت جاده‌ها",
    bodyStyle: "hypercar",
    price: 22000,
    minWpm: 62,
    maxSpeed: 360,
    acceleration: 96,
    handling: 95,
    defaultPaintId: "gold",
    defaultRimId: "chrome",
    description:
      "نهایت مهندسی سرعت و قدرت؛ فقط برای قهرمانانی که سرعت تایپشان از ۶۲ کلمه در دقیقه می‌گذرد.",
    badgeColor: "#FBBF24",
  },
];

export const TRACK_SPECS: TrackSpec[] = [
  {
    id: "hemmat",
    name: "بزرگراه همت (غروب تهران)",
    location: "تهران",
    environment: "city-dusk",
    lengthMeters: 520,
    baseReward: 320,
    difficultyBias: "easy",
    description: "بزرگراه در غروب آتشین در کنار کوه‌های البرز، نورپردازی چراغ‌ها و نمای برج‌های پایتخت.",
    skyTop: "#12132D",
    skyMid: "#6D2844",
    skyHorizon: "#F59E0B",
    accentHex: "#F59E0B",
  },
  {
    id: "alborz",
    name: "جاده کوهستانی البرز",
    location: "رشته‌کوه البرز",
    environment: "mountain-day",
    lengthMeters: 640,
    baseReward: 460,
    difficultyBias: "medium",
    description: "مسیر پرنشاط کوهستانی در کنار قله‌های برفی، درختان کاج و هوای آفتابی.",
    skyTop: "#0369A1",
    skyMid: "#38BDF8",
    skyHorizon: "#BAE6FD",
    accentHex: "#0EA5E9",
  },
  {
    id: "persiangulf",
    name: "بلوار ساحلی خلیج فارس",
    location: "کیش و جنوب",
    environment: "coastal",
    lengthMeters: 740,
    baseReward: 620,
    difficultyBias: "hard",
    description: "بزرگراه ساحلی در کنار دریای فیروزه‌ای و نخل‌های بلند با باد گرم دریایی.",
    skyTop: "#0F766E",
    skyMid: "#06B6D4",
    skyHorizon: "#FEF3C7",
    accentHex: "#14B8A6",
  },
  {
    id: "azadi",
    name: "پیست حرفه‌ای شبانه آزادی",
    location: "مجموعه آزادی",
    environment: "night-circuit",
    lengthMeters: 860,
    baseReward: 850,
    difficultyBias: "legend",
    description: "پیست مسابقه‌ای شبانه زیر نورافکن‌های ورزشگاه با جدول‌های قرمز و سفید و سکوهای پرهیجان.",
    skyTop: "#0B1120",
    skyMid: "#1E293B",
    skyHorizon: "#312E81",
    accentHex: "#A855F7",
  },
];

export const DIFFICULTY_SPECS: Record<DifficultyId, DifficultySpec> = {
  easy: {
    id: "easy",
    name: "آسان",
    description: "جملات کوتاه و رایج فارسی",
    rewardMultiplier: 1.0,
    aiMinWpm: 16,
    aiMaxWpm: 28,
    aiErrorRate: 0.08,
    badgeColor: "#10B981",
  },
  medium: {
    id: "medium",
    name: "متوسط",
    description: "متن‌های روان با ریتم جاده‌ای",
    rewardMultiplier: 1.35,
    aiMinWpm: 27,
    aiMaxWpm: 42,
    aiErrorRate: 0.06,
    badgeColor: "#38BDF8",
  },
  hard: {
    id: "hard",
    name: "حرفه‌ای",
    description: "جملات ترکیبی و دقیق با نیم‌فاصله",
    rewardMultiplier: 1.75,
    aiMinWpm: 40,
    aiMaxWpm: 56,
    aiErrorRate: 0.045,
    badgeColor: "#F59E0B",
  },
  legend: {
    id: "legend",
    name: "افسانه‌ای",
    description: "چالش قهرمانی برای سرعت‌بالاها",
    rewardMultiplier: 2.3,
    aiMinWpm: 54,
    aiMaxWpm: 74,
    aiErrorRate: 0.03,
    badgeColor: "#EF4444",
  },
};

export const RIVAL_PROFILES: RivalProfile[] = [
  {
    id: "rival-arash",
    name: "آرش تندرو",
    carId: "pars-elx",
    paintId: "gulf",
    rimId: "turbine",
    skillOffset: 1.04,
  },
  {
    id: "rival-sara",
    name: "سارا رادمنش",
    carId: "soren-rc",
    paintId: "ruby",
    rimId: "honeycomb",
    skillOffset: 0.96,
  },
  {
    id: "rival-pouya",
    name: "پویا کاظمی",
    carId: "dena-gt",
    paintId: "emerald",
    rimId: "carbon",
    skillOffset: 0.88,
  },
  {
    id: "rival-mahsa",
    name: "مهسا فرهادی",
    carId: "tara-rs",
    paintId: "amber",
    rimId: "chrome",
    skillOffset: 1.08,
  },
  {
    id: "rival-kian",
    name: "کیان شریفی",
    carId: "saba-turbo",
    paintId: "gold",
    rimId: "sport5",
    skillOffset: 0.82,
  },
  {
    id: "rival-nima",
    name: "نیما سپهر",
    carId: "simorgh-hyper",
    paintId: "obsidian",
    rimId: "carbon",
    skillOffset: 1.12,
  },
];

export const RACE_PASSAGES: RacePassage[] = [
  // Easy passages (short, everyday Persian words)
  {
    id: "e1",
    difficulty: "easy",
    category: "جاده‌ها",
    text: "آسمان شهر آرام و روشن است. ماشین قرمز از کنار پارک می‌گذرد و به سوی خط پایان حرکت می‌کند. هر کلمه درست به تو سرعت تازه می‌دهد.",
  },
  {
    id: "e2",
    difficulty: "easy",
    category: "مسابقه",
    text: "چراغ سبز روشن شد و رقابت شروع شد. دست خود را آماده کن و با دقت تایپ کن تا از همه جلو بزنی و برنده این مسابقه شوی.",
  },
  {
    id: "e3",
    difficulty: "easy",
    category: "روزمره",
    text: "صبح زود هوای خنک خیابان پر از نشاط است. راننده با لبخند فرمان را می‌گیرد و با سرعت منظم تا انتهای بزرگراه پیش می‌رود.",
  },
  {
    id: "e4",
    difficulty: "easy",
    category: "تمرین",
    text: "دقت در نوشتن مهم‌تر از عجله است. اگر آرام و بدون اشتباه بنویسی، سرعت ماشین پیوسته بالا می‌رود و رکورد بهتری ثبت می‌کنی.",
  },
  {
    id: "e5",
    difficulty: "easy",
    category: "سفر",
    text: "جاده سبز شمال پر از درختان بلند و هوای تازه است. همه همراهان شاد هستند و صدای موتور در سکوت دره آرام به گوش می‌رسد.",
  },

  // Medium passages
  {
    id: "m1",
    difficulty: "medium",
    category: "مسابقه خیابانی",
    text: "در بزرگراه خلوت غروب، نور طلایی خورشید روی شیشه خودروها می‌تابد. رانندگان با تمرکز کامل منتظر فرمان شروع هستند تا مهارت تایپ خود را نشان دهند. هر اشتباه کوچک ترمزی ناگهانی است، پس ریتم کلمات را حفظ کن.",
  },
  {
    id: "m2",
    difficulty: "medium",
    category: "فرهنگ و شهر",
    text: "کوه‌های بلند البرز مثل دیوار سفیدپوش بالای شهر ایستاده‌اند. مسیر کوهستانی پیچ‌های تند و چشم‌اندازهای دیدنی دارد که تنها با رانندگی هوشیارانه و کنترل پیوسته سرعت می‌توان از آن عبور کرد و به قله رسید.",
  },
  {
    id: "m3",
    difficulty: "medium",
    category: "فناوری",
    text: "خودروهای مدرن با طراحی آیرودینامیک و موتورهای کم‌مصرف ساخته می‌شوند. رینگ‌های سبک‌وزن و ترمزهای دقیق باعث می‌شوند در سرعت‌های بالا تعادل خودرو حفظ شود و راننده حس اعتماد بیشتری داشته باشد.",
  },
  {
    id: "m4",
    difficulty: "medium",
    category: "ساحل جنوب",
    text: "باد گرم از روی موج‌های آبی خلیج فارس می‌وزد و نخل‌های کنار بلوار را تکان می‌دهد. مسابقه‌ای پرانرژی در این مسیر طولانی پیش روی توست؛ با هر جمله دقیق فاصله خود را با رقبای هوش مصنوعی بیشتر کن.",
  },
  {
    id: "m5",
    difficulty: "medium",
    category: "مهارت تایپ",
    text: "سرعت واقعی تایپ از تمرین پیوسته و شناخت جای درست حروف فارسی ساخته می‌شود. وقتی چشمانت جلوتر از انگشتانت کلمه بعدی را بخواند، حرکت ماشین نرم و پیوسته باقی می‌ماند و خط پایان نزدیک‌تر می‌شود.",
  },

  // Hard passages (rich vocabulary, half-spaces, punctuation)
  {
    id: "h1",
    difficulty: "hard",
    category: "پیست حرفه‌ای",
    text: "نورافکن‌های قدرتمند پیست شبانه آزادی، آسفالت تیره و براق را مثل آینه روشن کرده‌اند! تماشاگران روی سکوها بی‌صبرانه منتظر سبقت‌های هیجان‌انگیز هستند. اگر می‌خواهی بر سکوی نخست بایستی، باید حروف فارسی، نیم‌فاصله‌ها و نشانه‌گذاری‌ها را بی‌وقفه و با دقت بالا تایپ کنی.",
  },
  {
    id: "h2",
    difficulty: "hard",
    category: "مهندسی خودرو",
    text: "هماهنگی میان توربوشارژر، سیستم تعلیق اسپرت و لاستیک‌های چسبنده، راز شتاب‌گیری بی‌نقص در مستقیمی‌های طولانی است. راننده‌ای که ریتم نفس‌گیر مسابقه را از دست ندهد و به‌جای فشار بی‌مورد، تمرکز خود را حفظ کند، در ثانیه‌های پایانی اختلاف چشم‌گیری می‌سازد.",
  },
  {
    id: "h3",
    difficulty: "hard",
    category: "طبیعت ایران",
    text: "از جنگل‌های مه‌آلود شمال تا کویر پرستاره مرکزی، جاده‌های این سرزمین پر از رنگ و شگفتی هستند. هر مسیر شخصیت منحصربه‌فرد خودش را دارد؛ گاهی آرام و رویایی مثل غروب ساحل، و گاهی چالش‌برانگیز و تند مثل گردنه‌های برفی زمستان!",
  },
  {
    id: "h4",
    difficulty: "hard",
    category: "چالش تمرکز",
    text: "در رقابت‌های نفس‌گیر، کوچک‌ترین تردید یا اشتباه تایپی باعث افت سرعت و نزدیک‌شدن رقیبان سرسخت می‌شود. اما یک راننده حرفه‌ای آرامش خود را حفظ می‌کند؛ اشتباه را سریع اصلاح کرده و با موجی از شتاب تازه، دوباره پیشتازی را پس می‌گیرد.",
  },
  {
    id: "h5",
    difficulty: "hard",
    category: "آینده سرعت",
    text: "پیشرفت فناوری در دنیای بازی‌های موبایلی، تجربه‌ای نزدیک به مسابقات واقعی را در کف دست ما قرار داده است. ترکیب هوش مصنوعی هوشمند، صداگذاری پویا و کنترل دقیق با کیبورد استاندارد گوشی، باعث می‌شود هر دور مسابقه داستانی تازه و به‌یادماندنی بسازد.",
  },

  // Legend passages (long championship text, punctuation, rich Persian phrases)
  {
    id: "l1",
    difficulty: "legend",
    category: "فینال قهرمانی",
    text: "به مرحله نهایی قهرمانی راننده تایپی خوش آمدی! این‌جا دیگر جای اشتباه یا توقف کوتاه نیست؛ چراغ‌های استارت یکی‌یکی خاموش می‌شوند و غرش موتورها فضای ورزشگاه را پر می‌کند. رقبای افسانه‌ای با سرعتی خیره‌کننده در کنار تو حرکت می‌کنند، اما تنها کسی که بتواند کلمات پیچیده و نشانه‌گذاری‌های دقیق را هم‌زمان و بی‌درنگ بنویسد، پرچم شطرنجی خط پایان را به نام خود ثبت خواهد کرد!",
  },
  {
    id: "l2",
    difficulty: "legend",
    category: "تاریخ سرعت",
    text: "از نخستین کالسکه‌های بخار تا ابرخودروهای امروزی، آرزوی انسان همیشه فراتر رفتن از مرزهای سرعت بوده است. در این مسیر پرماجرا، شجاعت رانندگان با دقت مهندسان گره خورد تا شاهکارهایی بی‌بدیل خلق شوند. اکنون نوبت توست که با تسلط بی‌چون‌وچرا بر زبان فارسی و هماهنگی کامل ذهن و دست، افسانه شخصی خود را روی آسفالت داغ پیست بنویسی و جایگاه نخست را تصاحب کنی.",
  },
  {
    id: "l3",
    difficulty: "legend",
    category: "شب بزرگراه",
    text: "ساعت از نیمه‌شب گذشته و تنها نور چراغ‌های زنون خودروها خط‌کشی سفید جاده را می‌شکافد. نسیم سرد کوهستان از دریچه هوا جریان دارد و ضربان قلب با بالا رفتن عدد سرعت‌سنج هماهنگ می‌شود! هر ضربه دقیق، شعله‌ای از انرژی را به پیشرانه می‌رساند و ماشین را چون تیری از کمان رهاشده جلو می‌راند؛ با تمام توان و آرامش، تا آخرین نقطه جمله بجنگ.",
  },
  {
    id: "l4",
    difficulty: "legend",
    category: "حکمت رقابت",
    text: "قهرمانان واقعی تنها با رقبای کنارشان نمی‌جنگند؛ نبرد اصلی آن‌ها با رکوردهای دیروز خودشان است! هر بار که با دقت بالاتر از نودوپنج درصد به پایان مسیر می‌رسی، گامی بلند به سوی کمال برداشته‌ای. سرعت بی‌کنترل تو را از مسیر خارج می‌کند، اما دقت هم‌زمان با ریتم تند، ترکیبی شکست‌ناپذیر می‌سازد که هیچ هوش مصنوعی‌ای یارای مقابله با آن را نخواهد داشت.",
  },
];

export function getCarById(id: string): CarSpec {
  return CAR_SPECS.find((c) => c.id === id) ?? CAR_SPECS[0];
}

export function getPaintById(id: string): PaintColor {
  return PAINT_COLORS.find((p) => p.id === id) ?? PAINT_COLORS[0];
}

export function getRimById(id: string): RimSpec {
  return RIM_SPECS.find((r) => r.id === id) ?? RIM_SPECS[0];
}

export function getTrackById(id: string): TrackSpec {
  return TRACK_SPECS.find((t) => t.id === id) ?? TRACK_SPECS[0];
}

export function getPassageForRace(difficulty: DifficultyId, lastId?: string): RacePassage {
  const pool = RACE_PASSAGES.filter((p) => p.difficulty === difficulty);
  const candidates = pool.filter((p) => p.id !== lastId);
  const finalPool = candidates.length > 0 ? candidates : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}
