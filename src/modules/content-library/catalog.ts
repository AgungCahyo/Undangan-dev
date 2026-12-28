import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export type ContentCategoryId =
  | "scripture"
  | "prayer"
  | "opening"
  | "quote"
  | "story"
  | "event_intro"
  | "thanks"
  | "closing"
  | "guest_info";

export type ContentTargetField =
  | "openingQuote"
  | "closingMessage"
  | "storyIntro"
  | "eventIntro"
  | "thanksNote"
  | "guestInfo";

export interface ContentCategoryMeta {
  id: ContentCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  targetField: ContentTargetField;
}

export interface ContentLibraryEntry {
  id: string;
  category: ContentCategoryId;
  title: string;
  text: string;
  source?: string;
  translationVersion?: string;
  tone: "islami" | "romantis" | "formal" | "minimalis" | "hangat";
  recommended?: boolean;
  tags: string[];
}

export interface CopyPack {
  id: string;
  name: string;
  tagline: string;
  tone: "islami" | "romantis" | "formal" | "minimalis";
  description: string;
  entries: {
    openingQuote: { title: string; text: string; source?: string; translationVersion?: string };
    closingMessage: { title: string; text: string };
    storyIntro?: { title: string; text: string };
    eventIntro?: { title: string; text: string };
    thanksNote?: { title: string; text: string };
    guestInfo?: { title: string; text: string };
  };
}

export const CONTENT_CATEGORIES: readonly ContentCategoryMeta[] = [
  {
    id: "scripture",
    label: "Ayat Suci & Kutipan Keagamaan",
    shortLabel: "Ayat & Dalil",
    description: "Kutipan kitab suci terverifikasi lengkap dengan sumber dan versi terjemahan.",
    targetField: "openingQuote",
  },
  {
    id: "prayer",
    label: "Doa & Harapan Pernikahan",
    shortLabel: "Doa & Harapan",
    description: "Untaian doa hangat dan harapan baik untuk perjalanan rumah tangga.",
    targetField: "openingQuote",
  },
  {
    id: "opening",
    label: "Pembukaan Undangan",
    shortLabel: "Pembukaan",
    description: "Sapaan awal yang sopan dan ramah untuk menyambut tamu undangan.",
    targetField: "openingQuote",
  },
  {
    id: "quote",
    label: "Kutipan Romantis",
    shortLabel: "Kutipan",
    description: "Kalimat singkat yang hangat dan menyentuh tentang cinta dan kebersamaan.",
    targetField: "openingQuote",
  },
  {
    id: "story",
    label: "Cerita Perjalanan Cinta",
    shortLabel: "Cerita Cinta",
    description: "Titik awal untuk menceritakan pertemuan pertama hingga hari bahagia.",
    targetField: "storyIntro",
  },
  {
    id: "event_intro",
    label: "Pengantar Acara",
    shortLabel: "Pengantar Acara",
    description: "Kalimat singkat sebelum daftar jadwal akad, pemberkatan, atau resepsi.",
    targetField: "eventIntro",
  },
  {
    id: "thanks",
    label: "Ucapan Terima Kasih",
    shortLabel: "Terima Kasih",
    description: "Ungkapan syukur atas doa, perhatian, dan kehadiran keluarga serta sahabat.",
    targetField: "thanksNote",
  },
  {
    id: "closing",
    label: "Penutup Undangan",
    shortLabel: "Penutup",
    description: "Kalimat penutup yang tulus untuk mengakhiri undangan pernikahan.",
    targetField: "closingMessage",
  },
  {
    id: "guest_info",
    label: "Informasi Tambahan Tamu",
    shortLabel: "Info Tamu",
    description: "Pengingat halus soal kehadiran tepat waktu, pakaian, atau doa restu.",
    targetField: "guestInfo",
  },
] as const;

/**
 * Curated content library.
 * Scriptural entries strictly use verified references and explicitly note the translation version.
 * Non-scriptural entries are original KalaNikah editorial copy meant as editable starting points.
 */
export const CONTENT_LIBRARY_ENTRIES: readonly ContentLibraryEntry[] = [
  // 1. Ayat Suci & Kutipan Keagamaan (strictly verified references)
  {
    id: "scr-arrum-21",
    category: "scripture",
    title: "QS. Ar-Rum: 21 — Sakinah, Mawaddah, Warahmah",
    text: "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.",
    source: "QS. Ar-Rum [30]: 21",
    translationVersion: "Terjemahan Al-Qur'an Kementerian Agama RI",
    tone: "islami",
    recommended: true,
    tags: ["islam", "quran", "sakinah", "mawaddah", "kasih sayang"],
  },
  {
    id: "scr-adz-dzariyat-49",
    category: "scripture",
    title: "QS. Adz-Dzariyat: 49 — Diciptakan Berpasang-pasangan",
    text: "Dan segala sesuatu Kami ciptakan berpasang-pasangan agar kamu mengingat (kebesaran Allah).",
    source: "QS. Adz-Dzariyat [51]: 49",
    translationVersion: "Terjemahan Al-Qur'an Kementerian Agama RI",
    tone: "islami",
    recommended: true,
    tags: ["islam", "quran", "berpasangan", "singkat"],
  },
  {
    id: "scr-an-naba-8",
    category: "scripture",
    title: "QS. An-Naba': 8 — Penciptaan Berpasangan",
    text: "Dan Kami menciptakan kamu berpasang-pasangan.",
    source: "QS. An-Naba' [78]: 8",
    translationVersion: "Terjemahan Al-Qur'an Kementerian Agama RI",
    tone: "minimalis",
    tags: ["islam", "quran", "minimalis", "singkat"],
  },
  {
    id: "scr-korintus-13-4",
    category: "scripture",
    title: "1 Korintus 13: 4 & 7 — Kasih Itu Sabar",
    text: "Kasih itu sabar; kasih itu murah hati; ia tidak cemburu. Ia menutupi segala sesuatu, percaya segala sesuatu, mengharapkan segala sesuatu, sabar menanggung segala sesuatu.",
    source: "1 Korintus 13: 4, 7",
    translationVersion: "Alkitab Terjemahan Baru (LAI)",
    tone: "formal",
    tags: ["kristen", "alkitab", "kasih", "sabar"],
  },

  // 2. Doa & Harapan Pernikahan
  {
    id: "pry-sakinah-hangat",
    category: "prayer",
    title: "Doa Rumah Tangga Tenteram",
    text: "Dengan penuh rasa syukur, kami memohon doa restu agar rumah tangga yang kami bangun senantiasa dipenuhi ketenangan, saling pengertian, dan keberkahan hingga akhir hayat.",
    tone: "islami",
    recommended: true,
    tags: ["doa", "restu", "tenteram", "berkah"],
  },
  {
    id: "pry-langkah-baru",
    category: "prayer",
    title: "Harapan Langkah Baru Bersama",
    text: "Semoga setiap langkah yang kami tempuh bersama selalu diberkahi kesehatan, rezeki yang lapang, serta hati yang saling menjaga dalam suka maupun duka.",
    tone: "hangat",
    tags: ["harapan", "kesehatan", "suka duka", "netral"],
  },
  {
    id: "pry-keluarga-sederhana",
    category: "prayer",
    title: "Doa Singkat & Tulus",
    text: "Doa dan restu Anda adalah hadiah terbaik bagi perjalanan baru kami. Semoga kebaikan yang dipanjatkan kembali pula kepada Anda dan keluarga.",
    tone: "minimalis",
    tags: ["singkat", "doa restu", "sederhana"],
  },

  // 3. Pembukaan Undangan
  {
    id: "opn-assalamualaikum",
    category: "opening",
    title: "Sapaan Islami Hangat",
    text: "Assalamu'alaikum warahmatullahi wabarakatuh. Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk hadir dalam hari bahagia kami.",
    tone: "islami",
    recommended: true,
    tags: ["salam", "islami", "formal", "keluarga"],
  },
  {
    id: "opn-formal-keluarga",
    category: "opening",
    title: "Sapaan Formal Keluarga",
    text: "Dengan penuh rasa hormat dan kebahagiaan, kami mengundang Bapak/Ibu/Saudara/i beserta keluarga untuk turut menjadi saksi dan memberikan doa restu pada pernikahan kami.",
    tone: "formal",
    recommended: true,
    tags: ["formal", "sopan", "orang tua", "keluarga"],
  },
  {
    id: "opn-santai-sahabat",
    category: "opening",
    title: "Sapaan Akrab & Hangat",
    text: "Halo keluarga dan sahabat tersayang, hari yang kami tunggu akhirnya tiba. Kehadiran Anda akan membuat perayaan kecil kami terasa jauh lebih bermakna.",
    tone: "romantis",
    tags: ["santai", "akrab", "sahabat", "modern"],
  },

  // 4. Kutipan Romantis
  {
    id: "qte-rumah",
    category: "quote",
    title: "Rumah Bukan Sekadar Tempat",
    text: "Rumah bukanlah sebuah tempat di peta, melainkan seseorang yang membuat langkah kita terasa tenang saat kembali.",
    tone: "romantis",
    recommended: true,
    tags: ["romantis", "rumah", "modern", "tenang"],
  },
  {
    id: "qte-dua-cerita",
    category: "quote",
    title: "Dua Cerita Menjadi Satu",
    text: "Dari dua cerita yang berbeda, kami belajar berjalan seiring dan merawat hari-hari sederhana menjadi kenangan seumur hidup.",
    tone: "hangat",
    tags: ["cerita", "sederhana", "hangat"],
  },
  {
    id: "qte-minimalis",
    category: "quote",
    title: "Janji Sederhana",
    text: "Memilih satu sama lain, hari ini, esok, dan di setiap musim kehidupan yang akan datang.",
    tone: "minimalis",
    recommended: true,
    tags: ["minimalis", "singkat", "modern"],
  },

  // 5. Cerita Perjalanan Cinta
  {
    id: "sty-pertemuan",
    category: "story",
    title: "Awal Pertemuan Sederhana",
    text: "Semua berawal dari pertemuan sederhana yang tidak pernah kami rencanakan. Percakapan singkat perlahan tumbuh menjadi rasa nyaman dan keyakinan untuk melangkah lebih jauh.",
    tone: "hangat",
    recommended: true,
    tags: ["cerita", "pertemuan", "awal"],
  },
  {
    id: "sty-bertumbuh",
    category: "story",
    title: "Saling Menguatkan Sepanjang Waktu",
    text: "Waktu mempertemukan kami dengan banyak cerita, tawa, dan pelajaran. Di setiap musim yang kami lalui, kami selalu kembali pada satu keputusan: tumbuh bersama.",
    tone: "romantis",
    tags: ["romantis", "proses", "perjalanan"],
  },
  {
    id: "sty-niat-baik",
    category: "story",
    title: "Niat Baik Menuju Pernikahan",
    text: "Dengan restu kedua orang tua dan keluarga besar, kami sepakat mengikat niat baik ini dalam ikatan pernikahan untuk membangun rumah tangga yang penuh kasih.",
    tone: "formal",
    tags: ["keluarga", "lamaran", "restu", "islami"],
  },

  // 6. Pengantar Acara
  {
    id: "evt-jadwal-utama",
    category: "event_intro",
    title: "Pengantar Rangkaian Acara",
    text: "Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir pada rangkaian acara berikut.",
    tone: "formal",
    recommended: true,
    tags: ["acara", "jadwal", "formal"],
  },
  {
    id: "evt-hangat",
    category: "event_intro",
    title: "Pengantar Acara Santai",
    text: "Simpan tanggalnya dan luangkan waktu untuk berbagi tawa serta doa bersama kami di momen spesial ini.",
    tone: "hangat",
    tags: ["santai", "ramah", "jadwal"],
  },
  {
    id: "evt-minimalis",
    category: "event_intro",
    title: "Pengantar Acara Ringkas",
    text: "Kami menantikan kehadiran Anda pada waktu dan tempat berikut.",
    tone: "minimalis",
    tags: ["singkat", "minimalis"],
  },

  // 7. Ucapan Terima Kasih
  {
    id: "thx-tulus",
    category: "thanks",
    title: "Terima Kasih atas Doa Restu",
    text: "Terima kasih yang sebesar-besarnya atas doa, cinta, dan perhatian yang telah diberikan kepada kami dan keluarga.",
    tone: "hangat",
    recommended: true,
    tags: ["terima kasih", "doa", "tulus"],
  },
  {
    id: "thx-formal",
    category: "thanks",
    title: "Terima Kasih Formal",
    text: "Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami sekeluarga mengucapkan terima kasih yang tulus.",
    tone: "formal",
    tags: ["formal", "keluarga", "sopan"],
  },
  {
    id: "thx-hadiah",
    category: "thanks",
    title: "Kehadiran Sebagai Hadiah Terindah",
    text: "Kehadiran dan doa baik Anda merupakan hadiah terindah bagi kami. Terima kasih telah menjadi bagian dari hari bahagia ini.",
    tone: "romantis",
    tags: ["hadiah", "kehadiran", "hangat"],
  },

  // 8. Penutup Undangan
  {
    id: "cls-islami",
    category: "closing",
    title: "Penutup Islami Hangat",
    text: "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu. Wassalamu'alaikum warahmatullahi wabarakatuh.",
    tone: "islami",
    recommended: true,
    tags: ["islami", "penutup", "doa restu"],
  },
  {
    id: "cls-formal-keluarga",
    category: "closing",
    title: "Penutup Formal & Sopan",
    text: "Merupakan kehormatan bagi kami beserta keluarga apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih atas perhatiannya.",
    tone: "formal",
    recommended: true,
    tags: ["formal", "keluarga", "sopan"],
  },
  {
    id: "cls-modern-ringkas",
    category: "closing",
    title: "Penutup Singkat & Hangat",
    text: "Kami tidak sabar menyambut Anda dan merayakan awal babak baru bersama. Sampai jumpa di hari bahagia kami.",
    tone: "minimalis",
    tags: ["modern", "singkat", "hangat"],
  },

  // 9. Informasi Tambahan Tamu
  {
    id: "inf-konfirmasi",
    category: "guest_info",
    title: "Pengingat Konfirmasi Kehadiran",
    text: "Mohon kesediaannya mengisi konfirmasi kehadiran di bawah agar kami dapat menyambut Anda dan keluarga dengan nyaman.",
    tone: "hangat",
    recommended: true,
    tags: ["rsvp", "konfirmasi", "tamu"],
  },
  {
    id: "inf-dresscode",
    category: "guest_info",
    title: "Anjuran Pakaian Nyaman",
    text: "Silakan kenakan busana bernuansa hangat dan nyaman. Yang terpenting bagi kami adalah senyum dan kebersamaan Anda.",
    tone: "minimalis",
    tags: ["pakaian", "dresscode", "nyaman"],
  },
  {
    id: "inf-waktu",
    category: "guest_info",
    title: "Pengingat Datang Lebih Awal",
    text: "Untuk kelancaran rangkaian acara, kami menyarankan tamu hadir 15 menit sebelum waktu dimulai.",
    tone: "formal",
    tags: ["waktu", "tepat waktu", "acara"],
  },
] as const;

export const COPY_PACKS: readonly CopyPack[] = [
  {
    id: "islami-elegan",
    name: "Islami Elegan",
    tagline: "Hangat, santun, dan dilengkapi ayat QS. Ar-Rum: 21",
    tone: "islami",
    description:
      "Cocok untuk pasangan yang menginginkan nuansa islami yang tenang, berkelas, dan tetap ramah bagi seluruh keluarga.",
    entries: {
      openingQuote: {
        title: "QS. Ar-Rum: 21",
        text: "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.",
        source: "QS. Ar-Rum [30]: 21",
        translationVersion: "Terjemahan Al-Qur'an Kementerian Agama RI",
      },
      closingMessage: {
        title: "Penutup Islami Hangat",
        text: "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu. Wassalamu'alaikum warahmatullahi wabarakatuh.",
      },
      storyIntro: {
        title: "Niat Baik Menuju Pernikahan",
        text: "Dengan restu kedua orang tua dan keluarga besar, kami sepakat mengikat niat baik ini dalam ikatan pernikahan untuk membangun rumah tangga yang penuh kasih.",
      },
      eventIntro: {
        title: "Pengantar Rangkaian Acara",
        text: "Dengan memohon rahmat Tuhan Yang Maha Esa, kami mengundang Anda untuk hadir pada rangkaian acara berikut.",
      },
      thanksNote: {
        title: "Terima Kasih atas Doa Restu",
        text: "Terima kasih yang sebesar-besarnya atas doa dan perhatian tulus yang telah diberikan kepada kami dan keluarga.",
      },
      guestInfo: {
        title: "Konfirmasi Kehadiran",
        text: "Mohon kesediaannya mengisi konfirmasi kehadiran agar kami dapat menyambut Anda dengan nyaman.",
      },
    },
  },
  {
    id: "islami-sederhana",
    name: "Islami Sederhana",
    tagline: "Ringkas, rendah hati, dan langsung menyentuh",
    tone: "islami",
    description:
      "Pilihan tepat untuk akad intim atau perayaan keluarga yang sederhana dengan pesan padat dan tulus.",
    entries: {
      openingQuote: {
        title: "QS. Adz-Dzariyat: 49",
        text: "Dan segala sesuatu Kami ciptakan berpasang-pasangan agar kamu mengingat (kebesaran Allah).",
        source: "QS. Adz-Dzariyat [51]: 49",
        translationVersion: "Terjemahan Al-Qur'an Kementerian Agama RI",
      },
      closingMessage: {
        title: "Penutup Ringkas Islami",
        text: "Doa dan restu Anda adalah hadiah terbaik bagi perjalanan baru kami. Wassalamu'alaikum warahmatullahi wabarakatuh.",
      },
      eventIntro: {
        title: "Pengantar Acara Singkat",
        text: "Kami menantikan kehadiran Anda pada waktu dan tempat berikut.",
      },
      thanksNote: {
        title: "Terima Kasih",
        text: "Terima kasih atas doa restu dan kebaikan Anda untuk keluarga kami.",
      },
    },
  },
  {
    id: "modern-romantis",
    name: "Modern Romantis",
    tagline: "Puitis ringan, hangat, dan dekat dengan sahabat",
    tone: "romantis",
    description:
      "Dirancang untuk pasangan modern yang ingin undangan terasa akrab, personal, dan tidak terlalu kaku.",
    entries: {
      openingQuote: {
        title: "Rumah Bukan Sekadar Tempat",
        text: "Rumah bukanlah sebuah tempat di peta, melainkan seseorang yang membuat langkah kita terasa tenang saat kembali.",
      },
      closingMessage: {
        title: "Sampai Jumpa di Hari Bahagia",
        text: "Kami tidak sabar menyambut Anda dan merayakan awal babak baru bersama. Sampai jumpa di hari bahagia kami.",
      },
      storyIntro: {
        title: "Saling Menguatkan Sepanjang Waktu",
        text: "Waktu mempertemukan kami dengan banyak cerita, tawa, dan pelajaran. Di setiap musim yang kami lalui, kami selalu kembali pada satu keputusan: tumbuh bersama.",
      },
      eventIntro: {
        title: "Simpan Tanggalnya",
        text: "Simpan tanggalnya dan luangkan waktu untuk berbagi tawa serta doa bersama kami di momen spesial ini.",
      },
      thanksNote: {
        title: "Kehadiran Sebagai Hadiah Terindah",
        text: "Kehadiran dan doa baik Anda merupakan hadiah terindah bagi kami. Terima kasih telah menjadi bagian dari hari bahagia ini.",
      },
      guestInfo: {
        title: "Anjuran Pakaian",
        text: "Silakan kenakan busana bernuansa hangat dan nyaman. Yang terpenting bagi kami adalah senyum dan kebersamaan Anda.",
      },
    },
  },
  {
    id: "formal-keluarga",
    name: "Formal Keluarga",
    tagline: "Sopan, terstruktur, dan menghormati orang tua",
    tone: "formal",
    description:
      "Sangat sesuai untuk undangan yang dibagikan kepada rekan orang tua, tokoh keluarga, dan tamu resmi.",
    entries: {
      openingQuote: {
        title: "Sapaan Formal Keluarga",
        text: "Dengan penuh rasa hormat dan kebahagiaan, kami mengundang Bapak/Ibu/Saudara/i beserta keluarga untuk turut menjadi saksi dan memberikan doa restu pada pernikahan kami.",
      },
      closingMessage: {
        title: "Penutup Formal & Sopan",
        text: "Merupakan kehormatan bagi kami beserta keluarga apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih atas perhatiannya.",
      },
      storyIntro: {
        title: "Niat Baik Menuju Pernikahan",
        text: "Dengan restu kedua orang tua dan keluarga besar, kami sepakat mengikat niat baik ini dalam ikatan pernikahan untuk membangun rumah tangga yang penuh kasih.",
      },
      eventIntro: {
        title: "Pengantar Rangkaian Acara",
        text: "Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir pada rangkaian acara berikut.",
      },
      thanksNote: {
        title: "Terima Kasih Formal",
        text: "Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami sekeluarga mengucapkan terima kasih yang tulus.",
      },
      guestInfo: {
        title: "Pengingat Waktu",
        text: "Untuk kelancaran rangkaian acara, kami menyarankan tamu hadir 15 menit sebelum waktu dimulai.",
      },
    },
  },
  {
    id: "minimalis",
    name: "Minimalis",
    tagline: "Bersih, pendek, dan fokus pada hal terpenting",
    tone: "minimalis",
    description:
      "Ideal untuk tampilan modern minimalis agar teks tidak panjang di layar ponsel dan tetap elegan.",
    entries: {
      openingQuote: {
        title: "Janji Sederhana",
        text: "Memilih satu sama lain, hari ini, esok, dan di setiap musim kehidupan yang akan datang.",
      },
      closingMessage: {
        title: "Penutup Ringkas",
        text: "Terima kasih atas doa dan kehadiran Anda di hari istimewa kami.",
      },
      eventIntro: {
        title: "Waktu & Tempat",
        text: "Kami menantikan kehadiran Anda pada waktu dan tempat berikut.",
      },
      guestInfo: {
        title: "Konfirmasi Kehadiran",
        text: "Mohon konfirmasi kehadiran Anda melalui formulir di bawah ini.",
      },
    },
  },
] as const;

export function filterContentLibraryEntries(params: {
  category?: ContentCategoryId | "all";
  query?: string;
  favoriteIds?: ReadonlySet<string>;
  onlyFavorites?: boolean;
}): ContentLibraryEntry[] {
  const normalizedQuery = (params.query ?? "").trim().toLowerCase();
  return CONTENT_LIBRARY_ENTRIES.filter((entry) => {
    if (params.category && params.category !== "all" && entry.category !== params.category) {
      return false;
    }
    if (params.onlyFavorites && !(params.favoriteIds?.has(entry.id) ?? false)) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      entry.title,
      entry.text,
      entry.source ?? "",
      entry.tone,
      ...entry.tags,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function applyContentEntryToDocument(
  doc: InvitationDocumentV1,
  target: ContentTargetField,
  payload: { text: string; source?: string }
): InvitationDocumentV1 {
  const cleanText = payload.text.trim();
  if (!cleanText) return doc;

  const nextSections = doc.sections.map((section) => {
    if (target === "openingQuote" && section.type === "quote") {
      return {
        ...section,
        visible: true,
        props: {
          ...section.props,
          text: cleanText.slice(0, 600),
          translation: "",
          reference: payload.source ? payload.source.slice(0, 120) : section.props.reference,
          dir: "ltr" as const,
          lang: "id",
        },
      };
    }

    if (target === "closingMessage" && section.type === "closing") {
      return {
        ...section,
        visible: true,
        props: {
          ...section.props,
          message: cleanText.slice(0, 400),
        },
      };
    }

    if (target === "storyIntro" && section.type === "story") {
      return {
        ...section,
        visible: true,
        props: {
          ...section.props,
          intro: cleanText.slice(0, 320),
        },
      };
    }

    if (target === "eventIntro" && section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          subtitle: cleanText.slice(0, 240),
        },
      };
    }

    if (target === "thanksNote" && section.type === "closing") {
      return {
        ...section,
        visible: true,
        props: {
          ...section.props,
          message: cleanText.slice(0, 400),
        },
      };
    }

    if (target === "guestInfo" && section.type === "rsvp") {
      return {
        ...section,
        props: {
          ...section.props,
          subtitle: cleanText.slice(0, 240),
        },
      };
    }

    return section;
  });

  return {
    ...doc,
    sections: nextSections,
  };
}

export function applyCopyPackToDocument(
  doc: InvitationDocumentV1,
  pack: CopyPack
): InvitationDocumentV1 {
  let next = doc;
  next = applyContentEntryToDocument(next, "openingQuote", {
    text: pack.entries.openingQuote.text,
    source: pack.entries.openingQuote.source,
  });
  next = applyContentEntryToDocument(next, "closingMessage", {
    text: pack.entries.closingMessage.text,
  });
  if (pack.entries.storyIntro) {
    next = applyContentEntryToDocument(next, "storyIntro", {
      text: pack.entries.storyIntro.text,
    });
  }
  if (pack.entries.eventIntro) {
    next = applyContentEntryToDocument(next, "eventIntro", {
      text: pack.entries.eventIntro.text,
    });
  }
  if (pack.entries.guestInfo) {
    next = applyContentEntryToDocument(next, "guestInfo", {
      text: pack.entries.guestInfo.text,
    });
  }
  return next;
}
