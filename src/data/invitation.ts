export const fonts = {
  display: "Cormorant Garamond",
  body: "DM Sans",
} as const;

export const invitation = {
  meta: {
    title: "Ardian & Kirana Wedding",
    description:
      "Contoh undangan pernikahan digital KalaNikah. Pernikahan Ardian Pratama Putra dan Laras Ayu Kirana.",
    url: "https://kalanikah.id",
    ogImage: "/og-image.jpg",
  },

  cover: {
    image: "/assets/wedding/editorial-gold/hero.webp",
    label: "THE WEDDING OF",
  },

  couple: {
    groom: {
      name: "Ardian Pratama Putra",
      fullName: "Ardian Pratama Putra",
      parents: ["Bp. Hendra Pratama", "Ibu Ratna Dewi"],
      photo: "/assets/wedding/editorial-gold/portrait-groom.webp",
      socialLinks: {
        instagram: "https://instagram.com/kalanikah.id",
      },
    },
    bride: {
      name: "Laras Ayu Kirana",
      fullName: "Laras Ayu Kirana",
      parents: ["Bp. Budi Santoso", "Ibu Sari Lestari"],
      photo: "/assets/wedding/editorial-gold/portrait-bride.webp",
      socialLinks: {
        instagram: "https://instagram.com/kalanikah.id",
      },
    },
  },

  wedding: {
    date: "2027-06-20",
    displayDate: "20 Juni 2027",
    timezone: "Asia/Jakarta",
  },

  breather: {
    image: "/assets/wedding/editorial-gold/moment-wide.webp",
    caption: "",
  },

  storyImage: {
    image: "/assets/wedding/editorial-gold/portrait-closeup.webp"
  },

  quoteImage: {
    image: "/assets/wedding/editorial-gold/detail-square.webp"
  },

  events: {
    akad: {
      date: "20 Juni 2027",
      dayName: "Minggu",
      time: "08:00 – 10:00 WIB",
      venue: "Gedung Serbaguna Contoh",
      address: "Jl. Contoh Melati No. 12, Jakarta Selatan",
      mapsUrl: "https://maps.google.com/?q=Jakarta+Selatan",
    },
    reception: {
      date: "20 Juni 2027",
      dayName: "Minggu",
      time: "11:00 – 14:00 WIB",
      venue: "Gedung Serbaguna Contoh",
      address: "Jl. Contoh Melati No. 12, Jakarta Selatan",
      mapsUrl: "https://maps.google.com/?q=Jakarta+Selatan",
    },
  },

  quote: {
    quranic: "وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا",
    quranicTranslation:
      "Dan di antara tanda-tanda-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri.",
    quranicReference: "Ar-Rum: 21",
  },

  story: [
    {
      title: "Awal Pertemuan",
      date: "2022",
      description:
        "Pertama kali bertemu dalam sebuah kegiatan komunitas. Sebuah perkenalan sederhana yang menjadi awal dari perjalanan kami.",
    },
    {
      title: "Mulai Dekat",
      date: "2023",
      description:
        "Menghabiskan waktu bersama, berbagi cerita, dan mulai mengenal satu sama lain lebih jauh.",
    },
    {
      title: "Hari Lamaran",
      date: "2026",
      description:
        "Dengan restu kedua keluarga, kami memantapkan hati untuk melangkah ke jenjang pernikahan.",
    },
    {
      title: "Hari Pernikahan",
      date: "2027",
      description:
        "Hari ketika perjalanan kami memasuki babak baru. Memulai kehidupan bersama sebagai keluarga.",
    },
  ],

  gallery: [
    {
      id: 1,
      src: "/assets/wedding/editorial-gold/portrait-closeup.webp",
      alt: "Couple photo 1",
      aspect: "tall" as const,
    },
    {
      id: 4,
      src: "/assets/wedding/editorial-gold/detail-square.webp",
      alt: "Couple photo 4",
      aspect: "square" as const,
    },
    {
      id: 5,
      src: "/assets/wedding/editorial-gold/moment-wide.webp",
      alt: "Couple photo 5",
      aspect: "tall" as const,
    },
  ],

  rsvp: {
    deadline: "10 Juni 2027",
    deadlineNote: "Silakan konfirmasi kehadiran Anda",
    /** Nomor WA panitia — format: 628xxxxxxxxxx (tanpa + atau spasi) */
    waNumber: "",
  },

  gift: {
    note: "Kehadiran Anda adalah hadiah terbesar bagi kami.",
    methods: [
      {
        id: "bca-groom",
        owner: "groom" as const,
        type: "bank" as const,
        label: "Bank Central Asia (BCA)",
        accountNumber: "0000000001",
        accountHolder: "Ardian Pratama Putra",
      },
      {
        id: "mandiri-bride",
        owner: "bride" as const,
        type: "bank" as const,
        label: "Bank Mandiri",
        accountNumber: "0000000002",
        accountHolder: "Laras Ayu Kirana",
      },
    ],
  },

  closing: {
    message:
      "Merupakan suatu kebahagiaan dan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
    couple: "Ardian & Kirana",
  },

  maker: {
    name: "KalaNikah",
    url: "https://kalanikah.id",
  },

  audio: {
    src: "/audio/wedding3.mp3",
    lyricsSrc: "/lyrics/wedding3.lrc",
  },
};

export type Invitation = typeof invitation;
