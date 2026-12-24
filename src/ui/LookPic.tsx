// A small still picture of a look, in its chosen colours.
import React from 'react';
import { Image, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { rs } from '../core/calc';
import { FONTS } from '../theme/fonts';
import { isTree, themeOf, Vars } from '../theme/theme';
import { shapeXml } from './motion';
import { TREE_PICTURES } from './tree-pictures';
import { useApp } from './use';
const ART: Record<string, (c: Vars) => string> = {
  sunset: c =>
    `<circle cx="66" cy="34" r="14" fill="${c.sun}"/><path d="M0 48Q24 34 50 46T96 40V72H0Z" fill="${c.h1}"/><path d="M0 58Q30 48 60 56T96 52V72H0Z" fill="${c.h3}"/>`,
  dial: c =>
    `<path d="M20 60A30 30 0 1176 60" fill="none" stroke="${c.hink}" stroke-width="3"/><path d="M70 28A30 30 0 0176 60" fill="none" stroke="${c.now}" stroke-width="6"/><path d="M48 46L28 28" stroke="${c.now}" stroke-width="4" stroke-linecap="round"/><circle cx="48" cy="46" r="6" fill="${c.hink}"/>`,
  ring: c =>
    Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * 6.283 - 1.57;
      return `<circle cx="${48 + 30 * Math.cos(a)}" cy="${36 + 30 * Math.sin(a)}" r="${i === 9 ? 5 : i > 9 ? 2.4 : 3.6}" fill="${i === 9 ? c.now : i > 9 ? c.soon : c.bar}"/>`;
    }).join('') + `<circle cx="48" cy="36" r="20" fill="${c.hero}"/>`,
  chai: c =>
    `<path d="M32 26H64L60 66H36Z" fill="${c.now}"/><path d="M28 8H68L62 68H34Z" fill="none" stroke="${c.hink}" stroke-width="3" stroke-linejoin="round"/>`,
  metro: c =>
    `<path d="M10 18H84Q92 18 92 28T84 38H12Q4 38 4 48T12 58H44" fill="none" stroke="${c.now}" stroke-width="5"/>${[14, 32, 50, 68].map(x => `<circle cx="${x}" cy="18" r="4" fill="${c.hero}" stroke="${c.now}" stroke-width="2"/>`).join('')}<rect x="40" y="50" width="18" height="15" rx="4" fill="${c.hink}"/>`,
  battery: c =>
    `<rect x="6" y="20" width="78" height="36" rx="7" fill="none" stroke="${c.hink}" stroke-width="3"/><rect x="87" y="31" width="5" height="14" rx="2" fill="${c.hink}"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${12 + i * 14}" y="26" width="10" height="24" rx="2" fill="${i < 4 ? c.now : c.soon}"/>`).join('')}`,
  calendar: c =>
    Array.from(
      { length: 24 },
      (_, i) =>
        `<rect x="${6 + (i % 6) * 14.5}" y="${8 + Math.floor(i / 6) * 14.5}" width="11.5" height="11.5" rx="3" fill="${i === 15 ? c.hink : c.now}" opacity="${i === 15 ? 1 : i > 15 ? 0.12 : 0.2 + ((i * 7) % 5) * 0.18}"/>`,
    ).join(''),
  moon: c =>
    `<circle cx="48" cy="36" r="27" fill="${c.hink}" opacity=".12"/><path d="M48 9A27 27 0 0148 63A15 27 0 0048 9Z" fill="${c.now}" transform="rotate(-18 48 36)"/>`,
  trail: c =>
    `<path d="M4 64L22 56L36 50L52 38L64 34L64 72H4Z" fill="${c.now}" opacity=".3"/><path d="M4 64L22 56L36 50L52 38L64 34" fill="none" stroke="${c.now}" stroke-width="4" stroke-linejoin="round"/><path d="M88 22V4L74 9L88 14" fill="${c.hink}" stroke="${c.hink}" stroke-width="2"/><circle cx="64" cy="34" r="5" fill="${c.hink}"/>`,
  coins: c =>
    [0, 1, 2]
      .map(k =>
        Array.from(
          { length: [4, 5, 2][k] },
          (_, i) =>
            `<ellipse cx="${20 + k * 28}" cy="${62 - i * 9}" rx="12" ry="5" fill="${c.now}" stroke="${c.hero}" stroke-width="1.5"/>`,
        ).join(''),
      )
      .join(''),
  poster: c =>
    `<rect x="6" y="50" width="84" height="9" fill="${c.hink}" opacity=".16"/><rect x="6" y="50" width="60" height="9" fill="${c.now}"/>`,
  garden: c =>
    `<path d="M4 40Q26 26 48 40T92 40" fill="none" stroke="${c.leaf}" stroke-width="3"/>${[14, 26, 38, 50, 62, 74].map((x, i) => `<ellipse cx="${x}" cy="${i % 2 ? 48 : 28}" rx="5" ry="10" fill="${i === 3 ? c.now : c.leaf}" transform="rotate(${i % 2 ? -24 : 24} ${x} ${i % 2 ? 48 : 28})"/>`).join('')}`,
};
export function LookPic({ id }: { id: string }) {
  const { s, v } = useApp(),
    t = themeOf(s.design, id),
    c = t.v,
    tree = isTree(id),
    f = FONTS[id],
    bare = id === 'ring';
  return (
    <View
      style={{
        aspectRatio: 0.72,
        borderRadius: 11,
        overflow: 'hidden',
        backgroundColor: bare ? c.bg : id === 'sunset' ? c.s1 : c.hero,
        borderWidth: 1,
        borderColor: '#88888866',
      }}
    >
      <View style={{ padding: 8, paddingBottom: 0 }}>
        <Text style={{ fontFamily: f.bold, fontSize: 19, color: bare ? c.gink : c.hink }} numberOfLines={1}>
          {rs(Math.abs(v.rest))}
        </Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        {tree && t.first ? (
          <Image
            source={TREE_PICTURES[`${id}-2`] as number}
            resizeMode="cover"
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
          />
        ) : (
          <SvgXml
            width="100%"
            height="100%"
            viewBox="0 0 96 72"
            preserveAspectRatio="xMidYMax meet"
            xml={tree ? shapeXml(id, c.acc, c.on) : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72">${ART[id](c)}</svg>`}
            {...(tree ? { viewBox: '-30 -22 60 44' } : {})}
          />
        )}
      </View>
    </View>
  );
}
