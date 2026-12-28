import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { profile } from "@/lib/profile";

const itemClass =
  "glitch inline-flex items-center gap-2 rounded-md border border-[var(--green)] px-3 py-2 text-sm text-[var(--green)] hover:bg-[var(--green)] hover:text-[var(--black)]";

export function SocialLinks() {
  return (
    <ul className="flex flex-wrap gap-3">
      <li>
        <a
          href={profile.socials.github}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub (opens in a new tab)"
          className={itemClass}
        >
          <GitHubIcon className="h-4 w-4" />
          github
        </a>
      </li>
      <li>
        <a
          href={profile.socials.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn (opens in a new tab)"
          className={itemClass}
        >
          <LinkedInIcon className="h-4 w-4" />
          linkedin
        </a>
      </li>
    </ul>
  );
}
