// Minimal robots.txt evaluation (RFC 9309 subset): user-agent groups,
// Allow/Disallow with `*` and `$`, longest match wins, Allow wins ties.

type Rule = { allow: boolean; pattern: RegExp; length: number };

function patternToRegExp(path: string) {
  const escaped = path
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\\\$$/, "$");

  return new RegExp(`^${escaped}`);
}

export function parseRobotsTxt(content: string, userAgent: string) {
  const token = userAgent.split(/[\s/]/)[0].toLowerCase();
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let current: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    const separator = line.indexOf(":");

    if (separator === -1) {
      continue;
    }

    const field = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();

    if (field === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }

    lastWasAgent = false;

    if ((field === "allow" || field === "disallow") && current) {
      // An empty Disallow means "allow everything" and adds no rule.
      if (value) {
        current.rules.push({
          allow: field === "allow",
          pattern: patternToRegExp(value),
          length: value.length,
        });
      }
    }
  }

  const specific = groups.filter((group) =>
    group.agents.some((agent) => agent !== "*" && token.includes(agent)),
  );
  const selected = specific.length
    ? specific
    : groups.filter((group) => group.agents.includes("*"));

  return selected.flatMap((group) => group.rules);
}

export function isPathAllowed(rules: Rule[], path: string) {
  let best: Rule | null = null;

  for (const rule of rules) {
    if (!rule.pattern.test(path)) {
      continue;
    }

    if (
      !best ||
      rule.length > best.length ||
      (rule.length === best.length && rule.allow && !best.allow)
    ) {
      best = rule;
    }
  }

  return best ? best.allow : true;
}
