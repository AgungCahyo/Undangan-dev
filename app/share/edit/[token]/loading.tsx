import {
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierWreathMedallion,
} from "@/src/components/atelier/AtelierOrnaments";

export default function ShareEditLoading() {
  return (
    <div className="kn-workspace min-h-screen py-8 sm:py-10 px-4 sm:px-6" role="status" aria-label="Memuat halaman pengisian undangan">
      <div className="max-w-3xl w-full mx-auto space-y-5">
        <div className="ws-folio-panel relative overflow-hidden p-6 sm:p-7 flex items-center justify-between gap-5">
          <AtelierPaperWash variant="vellum" className="opacity-[0.18] mix-blend-multiply" />
          <AtelierCornerOrnament position="tr" variant="ukiran" className="w-24 sm:w-28 opacity-[0.14]" />
          <div className="relative z-10 space-y-3 flex-1 min-w-0">
            <div className="h-3 w-36 rounded-full kn-skeleton bg-[#dcc6a6]" />
            <div className="h-8 w-2/3 max-w-xs rounded-lg kn-skeleton bg-[#d5bc98]" />
            <div className="h-4 w-full max-w-md rounded-full kn-skeleton bg-[#e6d6be]" />
          </div>
          <div className="hidden sm:flex relative z-10 items-center justify-center w-20 h-20 rounded-full bg-[#faf2e4] border border-[#d6c2a5] shrink-0">
            <AtelierWreathMedallion variant="crest" className="w-12 opacity-40" />
          </div>
        </div>

        <AtelierDivider variant="filigree" className="opacity-50" />

        <div className="ws-folio-panel relative overflow-hidden p-6 sm:p-7 space-y-5">
          <AtelierPaperWash variant="cotton" className="opacity-[0.16] mix-blend-multiply" />
          <div className="relative z-10 space-y-5">
            <div className="flex flex-wrap gap-2">
              <div className="h-10 w-24 rounded-full kn-skeleton bg-[#5c1f24]/20" />
              <div className="h-10 w-24 rounded-full kn-skeleton bg-[#eadcc6]" />
              <div className="h-10 w-20 rounded-full kn-skeleton bg-[#eadcc6]" />
            </div>
            <div className="h-6 w-48 rounded-lg kn-skeleton bg-[#d8c19f]" />
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="h-3 w-24 rounded-full kn-skeleton bg-[#e6d6be]" />
                <div className="h-11 rounded-[12px] kn-skeleton bg-[#f2e8d7] border border-[#dccab0]/60" />
              </div>
              <div className="space-y-2">
                <div className="h-3 w-28 rounded-full kn-skeleton bg-[#e6d6be]" />
                <div className="h-11 rounded-[12px] kn-skeleton bg-[#f2e8d7] border border-[#dccab0]/60" />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="h-3 w-20 rounded-full kn-skeleton bg-[#e6d6be]" />
                <div className="h-11 rounded-[12px] kn-skeleton bg-[#f2e8d7] border border-[#dccab0]/60" />
              </div>
              <div className="space-y-2">
                <div className="h-3 w-32 rounded-full kn-skeleton bg-[#e6d6be]" />
                <div className="h-11 rounded-[12px] kn-skeleton bg-[#f2e8d7] border border-[#dccab0]/60" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
