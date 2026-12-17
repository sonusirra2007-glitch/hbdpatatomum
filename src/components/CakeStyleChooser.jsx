import React from 'react';
import { CAKE_STYLES } from '../data/cakeStyles';

export default function CakeStyleChooser({ selectedCakeId, onSelectCake }) {
  return (
    <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-white/65 bg-white/35 px-2.5 py-1.5 shadow-[0_10px_28px_rgba(124,58,237,0.14)] backdrop-blur-xl">
      <span className="hidden pl-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#312661] sm:inline">
        Cake:
      </span>
      {CAKE_STYLES.map((cake) => {
        const active = cake.id === selectedCakeId;
        return (
          <button
            key={cake.id}
            type="button"
            onClick={() => onSelectCake(cake.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[11px] font-semibold transition-all active:scale-95 ${
              active
                ? 'bg-gradient-to-r from-[#E67CB8] via-[#8F7AE6] to-[#5EAEE0] text-white shadow-sm'
                : 'bg-white/45 text-[#2B1F54] hover:bg-white/75'
            }`}
          >
            <img
              src={cake.thumb}
              alt={cake.name}
              className="h-5 w-5 rounded-full border border-white/80 object-cover"
            />
            <span>{cake.name}</span>
          </button>
        );
      })}
    </div>
  );
}
