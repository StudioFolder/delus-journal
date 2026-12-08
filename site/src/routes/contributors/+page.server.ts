// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
// The contributors of the published issues (a forthcoming issue's are
// not here until it is out, and it is not among the issues of someone
// also in an earlier one), each with where their name leads: their
// article — for now; their own page when it exists — and the spreads of
// that article, one of which is shown behind the list while their name is
// pointed at (`place`: where they are among its people)
import {articleOf, issues, people} from '#lib/data/fixtures.ts';
import {describe} from '#lib/head/descriptions.server.ts';

export const load = () => {
  const out = new Set(issues.filter((x) => !x.publication.forthcoming).map((x) => x.number));
  return {
    people: people
      .map((person) => {
        const article = articleOf(person.slug);
        return {
          ...person,
          issues: person.issues.filter((n) => out.has(n)),
          href: article?.href ?? `/contributors/${person.slug}/`,
          spreads: article?.contribution.spreads ?? [],
          place: Math.max(0, article?.contribution.people.indexOf(person.slug) ?? 0)
        };
      })
      .filter((person) => person.issues.length),
    description: describe('contributors')
  };
};
