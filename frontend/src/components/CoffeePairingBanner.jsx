import React from 'react';
import { Coffee, ExternalLink } from 'lucide-react';

const CoffeePairingBanner = ({ coffeePairing, onClickAffiliate }) => {
  if (!coffeePairing) return null;

  return (
    <div className="text-left space-y-3">
      <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-900/30 via-coffee-dark/70 to-black/60 border border-amber-400/25 space-y-2">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-widest">
          <Coffee size={14} /> 오늘의 맞춤 커피 페어링
        </div>
        <p className="text-sm sm:text-base text-white/90 font-semibold leading-relaxed break-keep">
          {coffeePairing}
        </p>
      </div>

      {/* 네이티브 B2B / 홈카페 제휴 카드 (에센스커피 연결) */}
      <a
        href="https://www.dalbitai.com"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onClickAffiliate?.('essence_coffee_pairing')}
        className="block p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-amber-400/30 transition-all group"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300/80">
              Essence Coffee · 파트너 추천
            </span>
            <p className="text-xs sm:text-sm font-bold text-white/90 break-keep">
              집에서도 매장급 아로마를 내리는 원두·분쇄도 추출 가이드
            </p>
          </div>
          <ExternalLink size={15} className="text-white/40 group-hover:text-amber-300 shrink-0 transition-colors" />
        </div>
      </a>
    </div>
  );
};

export default CoffeePairingBanner;
