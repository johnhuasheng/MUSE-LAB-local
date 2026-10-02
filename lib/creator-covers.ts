import type { CreatorReference } from './creator-references';

export type CreatorCover = {
  src: string; sourceUrl: string; alt: string; checkedAt: string;
  metadataField: 'lark:url:video_cover_image_url';
};

// Original platform link-preview metadata, not downloaded/rehosted creator media.
// Preserve signed URLs. Never substitute an avatar, recommended video or AI image.
export const CREATOR_COVERS: Readonly<Record<string, CreatorCover>> = {
  'daily-baby-lion': {
    src: "https://p3-pc-sign.douyinpic.com/image-cut-tos-priv/a75c3d1fa9f1f3a9ba818e5847c774f7~tplv-dy-resize-origshort-autoq-75:330.jpeg?biz_tag=pcweb_cover&from=327834062&lk3s=138a59ce&s=PackSourceEnum_AWEME_DETAIL&sc=cover&se=false&x-expires=2106306000&x-signature=oLgwnNdhn1dTrg5ScJ6nJs1i6IY%3D",
    sourceUrl: "https://www.douyin.com/video/7543669294795328802",
    alt: "宝宝小狮 · 通勤快速妆容的原帖分享封面",
    checkedAt: '2026-10-02T14:00:40Z', metadataField: 'lark:url:video_cover_image_url',
  },
  'low-bun-xiaochen': {
    src: "https://p9-pc-sign.douyinpic.com/tos-cn-v-c9e10a/oYI9RfEgDLDiHiMzBb5i2QfjSiBiABEItBUpSA~tplv-dy-resize-origshort-autoq-75:330.jpeg?biz_tag=pcweb_cover&from=327834062&lk3s=138a59ce&s=PackSourceEnum_AWEME_DETAIL&sc=cover&se=false&x-expires=2106306000&x-signature=cNkw%2BexZqp3Ksb6IDMi1%2FmqKxEE%3D",
    sourceUrl: "https://www.douyin.com/video/7584290438794743094",
    alt: "小陈。 · 温柔饱满低丸子头教程的原帖分享封面",
    checkedAt: '2026-10-02T14:00:40Z', metadataField: 'lark:url:video_cover_image_url',
  },
  'natural-brows-yuyuyu': {
    src: "https://p3-pc-sign.douyinpic.com/image-cut-tos-priv/0b1d3670c014228087446b849dba811f~tplv-dy-resize-origshort-autoq-75:330.jpeg?biz_tag=pcweb_cover&from=327834062&lk3s=138a59ce&s=PackSourceEnum_AWEME_DETAIL&sc=cover&se=false&x-expires=2106306000&x-signature=X7ez%2F9piM1VKqpZQSSC68ZbNu34%3D",
    sourceUrl: "https://www.douyin.com/video/7498550121552284938",
    alt: "余余余 · 自然毛流感野生眉教程的原帖分享封面",
    checkedAt: '2026-10-02T14:00:40Z', metadataField: 'lark:url:video_cover_image_url',
  },
  'clustered-features-zeshu': {
    src: "https://p3-pc-sign.douyinpic.com/image-cut-tos-priv/849f48ad25e8d3197c25dab7e8e9e73f~tplv-dy-resize-origshort-autoq-75:330.jpeg?biz_tag=pcweb_cover&from=327834062&lk3s=138a59ce&s=PackSourceEnum_AWEME_DETAIL&sc=cover&se=false&x-expires=2106306000&x-signature=9rggL6eoHWP0Cb8YadLh9tArbUU%3D",
    sourceUrl: "https://www.douyin.com/video/7463407945934474537",
    alt: "泽叔唠妆 · 集中型五官两款淡妆的原帖分享封面",
    checkedAt: '2026-10-02T14:00:40Z', metadataField: 'lark:url:video_cover_image_url',
  },
};

export function creatorCoverFor(reference: CreatorReference): CreatorCover | null {
  const cover = CREATOR_COVERS[reference.id];
  if (!cover || reference.platform !== '抖音' || cover.sourceUrl !== reference.url) return null;
  try {
    const image = new URL(cover.src);
    const source = new URL(cover.sourceUrl);
    if (image.protocol !== 'https:' || image.username || image.password
      || !/^p\d+-pc-sign\.douyinpic\.com$/.test(image.hostname)
      || source.hostname !== 'www.douyin.com' || !/^\/video\/\d+$/.test(source.pathname)
      || cover.metadataField !== 'lark:url:video_cover_image_url' || !cover.alt.trim()) return null;
    return cover;
  } catch { return null; }
}
