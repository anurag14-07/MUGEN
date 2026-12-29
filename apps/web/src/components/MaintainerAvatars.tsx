export interface MaintainerAvatar {
  readonly login: string;
  readonly source: string;
}

const SOURCE_NOTES: Readonly<Record<string, string>> = {
  contributor: "Top contributor",
  codeowners: "Listed in CODEOWNERS / MAINTAINERS",
  submitter: "Repository submitter",
};

export function MaintainerAvatars({
  maintainers,
}: Readonly<{ maintainers: readonly MaintainerAvatar[] }>) {
  if (maintainers.length === 0) {
    return <p>No maintainers recorded yet.</p>;
  }

  return (
    <ul className="maintainer-list" aria-label="Maintainers">
      {maintainers.map((maintainer) => {
        const note = SOURCE_NOTES[maintainer.source] ?? maintainer.source;
        return (
          <li key={`${maintainer.source}-${maintainer.login}`}>
            <a
              className="maintainer-avatar-link"
              href={`https://github.com/${maintainer.login}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`@${maintainer.login} on GitHub`}
              title={`@${maintainer.login} · ${note}`}
            >
              {/* biome-ignore lint/performance/noImgElement: GitHub avatar URLs are external and intentionally not optimized. */}
              <img
                className="maintainer-avatar"
                src={`https://avatars.githubusercontent.com/${encodeURIComponent(maintainer.login)}?size=80`}
                alt=""
                width={40}
                height={40}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
