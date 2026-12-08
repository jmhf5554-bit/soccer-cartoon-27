import React from 'react';
import { HairStyle, PlayerAppearance, TeamPreset } from '../game/types';

interface PlayerPortraitProps {
  team: TeamPreset;
  playerName?: string;
  playerNumber?: number;
  appearance?: PlayerAppearance;
}

const DEFAULT_APPEARANCE: PlayerAppearance = {
  skin: '#E5A876',
  hairColor: '#3B2114',
  hairStyle: 'curly',
};

function renderHairSvg(style: HairStyle, fill: string) {
  if (style === 'spiky') {
    return (
      <path
        d="M78 64 L74 44 L92 48 L100 22 L114 42 L125 18 L136 42 L152 26 L150 48 L166 44 L162 64 C148 52 134 50 120 50 C106 50 92 52 78 64 Z"
        fill={fill}
        stroke="#181826"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    );
  }
  if (style === 'mohawk') {
    return (
      <path
        d="M107 52 L104 20 L120 14 L136 20 L133 52 Z"
        fill={fill}
        stroke="#181826"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    );
  }
  if (style === 'fade') {
    return (
      <path
        d="M84 54 L86 30 Q120 22 154 30 L156 54 Q120 46 84 54 Z"
        fill={fill}
        stroke="#181826"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    );
  }
  if (style === 'short') {
    return (
      <path
        d="M76 66 C76 34 164 34 164 66 C152 54 138 50 120 50 C102 50 88 54 76 66 Z"
        fill={fill}
        stroke="#181826"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    );
  }
  return (
    <path
      d="M74 68 C72 48 84 32 98 30 C105 23 116 22 124 25 C134 22 146 27 152 34 C164 40 168 55 165 68 C158 55 148 48 136 50 C124 46 112 46 102 50 C90 48 80 56 74 68 Z"
      fill={fill}
      stroke="#181826"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
  );
}

export const PlayerPortrait: React.FC<PlayerPortraitProps> = ({
  team,
  playerName,
  playerNumber = 10,
  appearance = DEFAULT_APPEARANCE,
}) => {
  const displayName = playerName || team.rosterNames[2];
  return (
    <div className="relative w-full h-full min-h-[205px] rounded-2xl overflow-hidden border-2 border-slate-900/80 shadow-xl bg-gradient-to-b from-[#1D6FD8] via-[#2582EB] to-[#2E9E4B]">
      <svg viewBox="0 0 240 240" className="w-full h-full block" aria-label={`Jogador ${displayName}`}>
        <defs>
          <radialGradient id="floodLeft" cx="20%" cy="22%" r="35%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#93C5FD" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#1D6FD8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="floodRight" cx="80%" cy="22%" r="35%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#93C5FD" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#1D6FD8" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="240" height="190" fill="#1859B8" />
        <path d="M0 115 Q120 92 240 115 L240 185 L0 185 Z" fill="#123F8A" opacity="0.65" />
        <rect y="180" width="240" height="60" fill="#3FA649" />
        <ellipse cx="120" cy="182" rx="140" ry="12" fill="#4DC157" opacity="0.7" />

        <rect x="16" y="34" width="38" height="16" rx="4" fill="#E0F2FE" opacity="0.85" />
        <rect x="186" y="34" width="38" height="16" rx="4" fill="#E0F2FE" opacity="0.85" />
        <circle cx="35" cy="42" r="55" fill="url(#floodLeft)" />
        <circle cx="205" cy="42" r="55" fill="url(#floodRight)" />

        {/* Arms */}
        <path
          d="M66 155 L48 232 L69 232 L82 172 Z"
          fill={appearance.skin}
          stroke="#181826"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M174 155 L192 232 L171 232 L158 172 Z"
          fill={appearance.skin}
          stroke="#181826"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Jersey Torso & Sleeves */}
        <path
          d="M74 140 Q120 130 166 140 L185 168 L167 180 L162 170 L162 240 L78 240 L78 170 L73 180 L55 168 Z"
          fill={team.primary}
          stroke="#181826"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        <path d="M56 168 L73 179" stroke={team.secondary} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M184 168 L167 179" stroke={team.secondary} strokeWidth="4.5" strokeLinecap="round" />

        <path
          d="M99 136 Q120 156 141 136"
          fill="none"
          stroke={team.secondary}
          strokeWidth="5.5"
          strokeLinecap="round"
        />

        <rect x="106" y="114" width="28" height="28" rx="10" fill={appearance.skin} stroke="#181826" strokeWidth="3.2" />

        <circle cx="77" cy="84" r="9.5" fill={appearance.skin} stroke="#181826" strokeWidth="3" />
        <circle cx="163" cy="84" r="9.5" fill={appearance.skin} stroke="#181826" strokeWidth="3" />

        <path
          d="M78 68 C78 36 162 36 162 68 C162 104 144 124 120 124 C96 124 78 104 78 68 Z"
          fill={appearance.skin}
          stroke="#181826"
          strokeWidth="3.5"
        />

        {renderHairSvg(appearance.hairStyle, appearance.hairColor)}

        <rect x="89" y="61" width="22" height="7" rx="3" fill="#1E1B18" transform="rotate(-4 100 64)" />
        <rect x="129" y="61" width="22" height="7" rx="3" fill="#1E1B18" transform="rotate(4 140 64)" />

        <ellipse cx="101" cy="80" rx="9" ry="11" fill="#FFFFFF" stroke="#181826" strokeWidth="2.4" />
        <ellipse cx="139" cy="80" rx="9" ry="11" fill="#FFFFFF" stroke="#181826" strokeWidth="2.4" />
        <circle cx="102" cy="81" r="6.4" fill="#181826" />
        <circle cx="138" cy="81" r="6.4" fill="#181826" />
        <circle cx="99.5" cy="77.5" r="2.3" fill="#FFFFFF" />
        <circle cx="135.5" cy="77.5" r="2.3" fill="#FFFFFF" />

        <path d="M117 90 Q120 93 123 90" fill="none" stroke="#9A5E35" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M109 102 Q120 110 131 102" fill="none" stroke="#5A2F16" strokeWidth="2.8" strokeLinecap="round" />
      </svg>

      <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-transparent flex items-center justify-between">
        <span className="font-display font-bold text-sm text-white tracking-tight truncate">{displayName}</span>
        <span className="text-xs font-semibold text-amber-300 tabular-nums shrink-0">#{playerNumber}</span>
      </div>
    </div>
  );
};
