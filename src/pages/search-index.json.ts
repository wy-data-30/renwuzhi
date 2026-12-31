import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { withBase } from '../utils/paths';

export const GET: APIRoute = async () => {
  const entries = await getCollection('biographies');

  const records = entries.map((entry) => {
    const { data } = entry;
    const primaryAff = data.affiliations[0];

    return {
      slug: entry.id,
      url: withBase(`/biographies/${entry.id}/`),
      name: data.name,
      enName: data.enName,
      pinyin: data.pinyin,
      lifespan: data.lifespan,
      nationality: data.nationality,
      category: data.category,
      avatar: data.avatar ? withBase(data.avatar) : undefined,
      oneLiner: data.oneLiner,
      tags: data.tags,
      affiliations: data.affiliations.map(
        (a) => `${a.organization} ${a.role} (${a.period})`
      ),
      primaryRole: primaryAff
        ? `${primaryAff.organization} · ${primaryAff.role}`
        : data.nationality,
    };
  });

  return new Response(JSON.stringify(records), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
