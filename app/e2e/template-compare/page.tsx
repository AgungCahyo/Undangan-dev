import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplateCompareHarness } from "@/src/components/e2e/TemplateCompareHarness";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Template Visual Comparison Harness",
  robots: { index: false, follow: false },
};

function buildRichComparisonDocument(): InvitationDocumentV1 {
  const doc = structuredClone(nadiaDimasDocument);

  doc.sections = doc.sections.map((section) => {
    if (section.type === "events") {
      return {
        ...section,
        props: {
          ...section.props,
          items: [
            {
              id: "ceremony",
              title: "Akad Nikah",
              dateISO: "2027-02-14",
              dayName: "Minggu",
              times: [{ label: "Pagi", value: "08:00 – 10:00 WIB" }],
              venue: "Pendopo Rumah Kaca Menteng",
              address: "Jl. Imam Bonjol No. 24, Menteng, Jakarta Pusat",
              mapsUrl: "https://maps.google.com/?q=Menteng+Jakarta+Pusat",
              rsvpEnabled: true,
            },
            {
              id: "reception",
              title: "Resepsi Siang",
              dateISO: "2027-02-14",
              dayName: "Minggu",
              times: [{ label: "Siang", value: "12:00 – 15:00 WIB" }],
              venue: "Paviliun Taman Anggrek",
              address: "Jl. Senopati No. 18, Kebayoran Baru, Jakarta Selatan",
              mapsUrl: "https://maps.google.com/?q=Senopati+Jakarta+Selatan",
              rsvpEnabled: true,
            },
          ],
        },
      };
    }

    if (section.type === "story") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Our Story",
          subtitle: "Tiga bab perjalanan menuju hari perayaan",
          items: [
            {
              id: "meet",
              title: "Pertemuan di Yogyakarta",
              date: "Mei 2022",
              description:
                "Pertama kali berbincang di pameran fotografi analog di Prawirotaman, berbagi selera yang sama pada arsitektur tua dan kopi pagi.",
            },
            {
              id: "journey",
              title: "Tumbuh Bersama",
              date: "Agustus 2024",
              description:
                "Menjalani tahun-tahun penuh proyek kecil, perjalanan lintas kota, dan dukungan keluarga yang menguatkan langkah kami.",
            },
            {
              id: "engage",
              title: "Lamaran Keluarga",
              date: "November 2026",
              description:
                "Dua keluarga bertemu secara hangat di Jakarta untuk menyatukan niat baik menuju pernikahan di awal tahun berikutnya.",
            },
          ],
        },
      };
    }

    if (section.type === "gallery") {
      return {
        ...section,
        props: {
          ...section.props,
          sectionLabel: "Moments",
          items: [
            { id: "g1", src: "/assets/wedding/botanical-sage/hero.webp", alt: "Potret pasangan di taman", aspect: "tall" },
            { id: "g2", src: "/assets/wedding/botanical-sage/moment-wide.webp", alt: "Detail cahaya sore", aspect: "wide" },
            { id: "g3", src: "/assets/wedding/botanical-sage/detail-square.webp", alt: "Berjalan berdampingan", aspect: "square" },
            { id: "g4", src: "/assets/wedding/botanical-sage/portrait-closeup.webp", alt: "Tawa bersama", aspect: "tall" },
            { id: "g5", src: "/images/templates/botanical-sage-v2/conservatory-courtyard.jpg", alt: "Momen senja tenang", aspect: "square" },
          ],
        },
      };
    }

    return section;
  });

  const closingIdx = doc.sections.findIndex((s) => s.type === "closing");
  const giftSection: InvitationDocumentV1["sections"][number] = {
    id: "gift-compare",
    type: "digital_gift",
    visible: true,
    props: {
      sectionLabel: "Tanda Kasih",
      note: "Doa restu Anda adalah karunia terindah bagi kami. Apabila berkenan memberi tanda kasih, informasi berikut dapat digunakan.",
      revealedSubtitle: "Nomor rekening dan dompet digital resmi mempelai.",
      methods: [
        {
          id: "b-bride",
          owner: "bride",
          type: "bank",
          label: "Bank Mandiri",
          accountNumber: "1230009876543",
          accountHolder: "Nadia Putri Larasati",
        },
        {
          id: "e-bride",
          owner: "bride",
          type: "ewallet",
          label: "GoPay",
          accountNumber: "081234567890",
          accountHolder: "Nadia Putri Larasati",
        },
        {
          id: "b-groom",
          owner: "groom",
          type: "bank",
          label: "Bank Central Asia",
          accountNumber: "880011223344",
          accountHolder: "Dimas Arya Pratama",
        },
      ],
    },
  };
  const wishesSection: InvitationDocumentV1["sections"][number] = {
    id: "wishes-compare",
    type: "wishes",
    visible: true,
    props: {
      sectionLabel: "Ucapan & Doa",
    },
  };
  const imageBreakSection: InvitationDocumentV1["sections"][number] = {
    id: "break-compare",
    type: "image_break",
    visible: true,
    props: {
      image: "/assets/wedding/botanical-sage/moment-wide.webp",
      caption: "Jakarta · 14 Februari 2027",
    },
  };

  doc.sections.splice(closingIdx, 0, imageBreakSection, giftSection, wishesSection);
  return doc;
}

interface PageProps {
  searchParams: Promise<{
    template?: string;
    screen?: string;
    mode?: string;
    guest?: string;
    photobooth?: string;
  }>;
}

export default async function TemplateComparePage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const sp = await searchParams;
  const templateId = sp.template?.trim() || "editorial-gold";
  const screen = sp.screen === "content" ? "content" : "cover";
  const renderMode =
    sp.mode === "editor"
      ? "editor"
      : sp.mode === "published"
        ? "published"
        : "preview";

  const baseDocument = buildRichComparisonDocument();
  if (sp.photobooth === "1" || sp.photobooth === "true") {
    baseDocument.features = { ...baseDocument.features, photoBooth: true };
  }

  return (
    <TemplateCompareHarness
      templateId={templateId}
      baseDocument={baseDocument}
      screen={screen}
      renderMode={renderMode}
      guestName={sp.guest?.trim() || "Rendra Pratama & Keluarga"}
    />
  );
}
