import { Mail } from "lucide-react";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { profile } from "@/lib/profile";

const itemClass =
  "glitch inline-flex items-center gap-2 rounded-md border border-[var(--line)] px-3 py-2 text-sm text-[var(--text-dim)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]";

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
      <li>
        <a
          href={profile.socials.email}
          aria-label={`Email ${profile.name}`}
          className={itemClass}
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          email
        </a>
      </li>
    </ul>
  );
}
