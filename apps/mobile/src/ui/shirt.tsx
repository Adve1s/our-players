import type { League } from '@our-players/shared';
import { type ReactNode, useId } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Text as SvgText } from 'react-native-svg';
import { type Kit, kitOf, outlines } from '../lib/kits';
import { useColors } from '../theme';
import { FONTS } from '../tokens';

const WHITE = '#FBFCFA';
// The drawing's own box; every shirt is as wide and as tall, so a row of them hangs level.
const W = 200;
const H = 222;
export const SHIRT_RATIO = H / W;

const SWEATER = {
  body: 'M76 20 Q100 33 124 20 L151 31 Q159 70 155 106 L158 212 Q100 220 42 212 L45 106 Q41 70 49 31 Z',
  arms: 'M50 31 Q35 38 30 60 L10 160 Q21 172 40 170 L54 108 Q56 66 50 31 Z M150 31 Q165 38 170 60 L190 160 Q179 172 160 170 L146 108 Q144 66 150 31 Z',
};
const TANK =
  'M70 16 Q73 45 100 47 Q127 45 130 16 L145 20 Q142 62 164 82 L166 212 Q100 220 34 212 L36 82 Q58 62 55 20 Z';

type Look = { base: string; trim: string; second: string; ink: string; rim: string | null };
const look = (kit: Kit, white: boolean): Look =>
  white
    ? {
        base: WHITE,
        trim: kit.dark,
        second: kit.trim === '#FFFFFF' ? kit.dark : kit.trim,
        ink: kit.dark,
        rim: outlines(kit.trim, kit.dark) ? kit.trim : null,
      }
    : kit;

// Teko's capitals are about 0.43 of their size wide.
const fit = (text: string, room: number, max: number) =>
  Math.min(max, room / Math.max(1, text.length * 0.44));

function Sweater({ k, id, plain }: { k: Look; id: string; plain: boolean }) {
  return (
    <>
      <Path d={SWEATER.arms} fill={k.base} />
      <G clipPath={`url(#${id}a)`}>
        <Path
          d="M0 128 L70 142 V153 L0 139 Z M200 128 L130 142 V153 L200 139 Z"
          fill={k.trim}
          stroke={k.trim}
          strokeWidth={plain ? 9 : 0}
        />
        {plain ? null : (
          <Path
            d="M0 139 L70 153 V160 L0 146 Z M200 139 L130 153 V160 L200 146 Z"
            fill={k.second}
          />
        )}
      </G>
      {/* The sleeves hang behind the body, a shade darker. */}
      <Path d={SWEATER.arms} fill="#000000" opacity={0.14} />
      <Path d={SWEATER.body} fill={k.base} />
      <G clipPath={`url(#${id}b)`}>
        <Path
          d="M30 180 Q100 188 170 180 V193 Q100 201 30 193 Z"
          fill={k.trim}
          stroke={k.trim}
          strokeWidth={plain ? 9 : 0}
        />
        {plain ? null : (
          <Path d="M30 193 Q100 201 170 193 V200 Q100 208 30 200 Z" fill={k.second} />
        )}
      </G>
      <Path d="M76 20 Q100 33 124 20 L120 13 Q100 22 80 13 Z" fill={k.trim} />
    </>
  );
}

function Tank({ k, id, plain }: { k: Look; id: string; plain: boolean }) {
  return (
    <>
      <Path d={TANK} fill={k.base} />
      <G clipPath={`url(#${id}b)`}>
        <Path d="M28 80 L45 94 L47 222 H28 Z M172 80 L155 94 L153 222 H172 Z" fill={k.trim} />
        {plain ? null : (
          <Path d="M45 94 L49 98 L51 222 H47 Z M155 94 L151 98 L149 222 H153 Z" fill={k.second} />
        )}
        <Path
          d="M55 20 Q58 62 36 82 M145 20 Q142 62 164 82 M70 16 Q73 45 100 47 Q127 45 130 16"
          stroke={k.trim}
          strokeWidth={plain ? 14 : 9}
          fill="none"
        />
      </G>
    </>
  );
}

// The back of a shirt: the name bar over the number. A drawing, so whoever places it says it in words.
export function Shirt({
  league,
  abbrev,
  name = '',
  number = null,
  white = false,
  width,
  ghost = false,
}: {
  league: League;
  abbrev: string;
  name?: string;
  number?: string | null;
  white?: boolean;
  width: number;
  // The loading shirt: the cut alone, in the wall's own line colour.
  ghost?: boolean;
}) {
  const c = useColors();
  // useId's punctuation isn't safe inside url(#…).
  const id = `s${useId().replace(/\W/g, '')}`;
  const k: Look = ghost
    ? { base: c.line, trim: c.panel, second: c.line, ink: c.line, rim: null }
    : look(kitOf(league, abbrev), white);
  const hockey = league === 'NHL';
  const body = hockey ? SWEATER.body : TANK;
  // Under about 60 dp a name can't be read and thin stripes blur: broad ones, no lettering.
  const plain = width < 60;
  const digits = number ?? '';
  const size = fit(digits, hockey ? 112 : 94, hockey ? 124 : 114);
  const y = (hockey ? 151 : 160) - (124 - size) * (hockey ? 0.12 : 0.08);
  const plate = name.toUpperCase();
  return (
    <View aria-hidden style={{ width, height: width * SHIRT_RATIO, pointerEvents: 'none' }}>
      <Svg width={width} height={width * SHIRT_RATIO} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <ClipPath id={`${id}b`}>
            <Path d={body} />
          </ClipPath>
          <ClipPath id={`${id}a`}>
            <Path d={SWEATER.arms} />
          </ClipPath>
        </Defs>
        {hockey ? <Sweater k={k} id={id} plain={plain} /> : <Tank k={k} id={id} plain={plain} />}
        {plain ? null : (
          <G clipPath={`url(#${id}b)`}>
            <Path
              d="M60 216 Q68 150 56 112 M141 216 Q134 160 145 114"
              stroke="#000000"
              strokeWidth={5}
              opacity={0.08}
              fill="none"
            />
          </G>
        )}
        <Path
          d={hockey ? `${SWEATER.arms} ${body}` : body}
          fill="none"
          stroke={c.seam}
          strokeWidth={plain ? 5 : 1.6}
        />
        {plate === '' || plain ? null : (
          <SvgText
            x={100}
            y={hockey ? 63 : 76}
            textAnchor="middle"
            fontFamily={FONTS.block}
            fontSize={fit(plate, hockey ? 92 : 74, 25)}
            fill={k.ink}
          >
            {plate}
          </SvgText>
        )}
        {digits === '' || plain ? null : (
          <>
            {k.rim ? (
              <SvgText
                x={100}
                y={y}
                textAnchor="middle"
                fontFamily={FONTS.block}
                fontSize={size}
                fill={k.rim}
                stroke={k.rim}
                strokeWidth={8}
              >
                {digits}
              </SvgText>
            ) : null}
            <SvgText
              x={100}
              y={y}
              textAnchor="middle"
              fontFamily={FONTS.block}
              fontSize={size}
              fill={k.ink}
            >
              {digits}
            </SvgText>
          </>
        )}
      </Svg>
    </View>
  );
}

// A team anywhere in a line of text: its shirt, thumb-nail size.
export const Badge = ({
  league,
  abbrev,
  size = 26,
}: {
  league: League;
  abbrev: string;
  size?: number;
}) => <Shirt league={league} abbrev={abbrev} width={size} />;

// Folded on the bench: the top of the back, name bar up.
export function Folded({
  league,
  abbrev,
  name,
  number = null,
  white = false,
  width,
}: {
  league: League;
  abbrev: string;
  name: string;
  number?: string | null;
  white?: boolean;
  width: number;
}) {
  const c = useColors();
  const id = `f${useId().replace(/\W/g, '')}`;
  const k = look(kitOf(league, abbrev), white);
  const plate = name.toUpperCase();
  const shape = 'M8 14 Q10 8 18 8 H70 Q100 20 130 8 H182 Q190 8 192 14 L196 104 H4 Z';
  return (
    <View aria-hidden style={{ width, height: width * 0.52, pointerEvents: 'none' }}>
      <Svg width={width} height={width * 0.52} viewBox="0 0 200 104">
        <Defs>
          <ClipPath id={id}>
            <Path d={shape} />
          </ClipPath>
        </Defs>
        <Path d={shape} fill={k.base} />
        <G clipPath={`url(#${id})`}>
          <SvgText
            x={100}
            y={50}
            textAnchor="middle"
            fontFamily={FONTS.block}
            fontSize={fit(plate, 150, 34)}
            fill={k.ink}
          >
            {plate}
          </SvgText>
          {number ? (
            <SvgText
              x={100}
              y={140}
              textAnchor="middle"
              fontFamily={FONTS.block}
              fontSize={128}
              fill={k.ink}
            >
              {number}
            </SvgText>
          ) : null}
          {/* The fold's own thickness along the front edge. */}
          <Path d="M0 92 H200 V104 H0 Z" fill={k.trim} />
          <Path d="M0 92 H200" stroke="#000000" strokeWidth={2} opacity={0.25} />
        </G>
        <Path d="M70 8 Q100 20 130 8 L126 4 Q100 13 74 4 Z" fill={k.trim} />
        <Path d={shape} fill="none" stroke={c.seam} strokeWidth={1.6} />
      </Svg>
    </View>
  );
}

export function Hanger({ width }: { width: number }): ReactNode {
  const c = useColors();
  return (
    <View aria-hidden style={{ width, height: width * 0.19, pointerEvents: 'none' }}>
      <Svg width={width} height={width * 0.19} viewBox="0 0 200 38">
        <Path
          d="M100 5 a7 7 0 1 1 7 7 q-7 2 -7 9 M100 21 L56 37 M100 21 L144 37"
          fill="none"
          stroke={c.hanger}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
