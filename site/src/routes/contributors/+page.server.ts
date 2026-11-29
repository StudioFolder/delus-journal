// (On the server — the contents are read only there: see #lib/data/fixtures.ts,
// THE CONTENTS STAY ON THE SERVER. What is returned is written into the page.)
// The contributors of the published issues (a forthcoming issue's are
// not here until it is out, and it is not among the issues of someone
// also in an earlier one), each with where their name leads: their
// article — for now; their own page when it exists
import {articleOf, issues, people} from '#lib/data/fixtures.ts';

export const load = () => {
  const out = new Set(issues.filter((x) => !x.publication.forthcoming).map((x) => x.number));
  return {
    people: people
      .map((person) => ({
        ...person,
        issues: person.issues.filter((n) => out.has(n)),
        href: articleOf(person.slug)?.href ?? `/contributors/${person.slug}/`
      }))
      .filter((person) => person.issues.length)
  };
};
