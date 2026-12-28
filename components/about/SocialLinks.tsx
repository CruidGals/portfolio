import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { profile } from "@/lib/profile";
import { Pixelated } from "@/components/ui/Pixelated";

const itemClass =
  "inline-flex items-center gap-2 rounded-md border border-[var(--green)] px-3 py-2 text-sm text-[var(--green)] transition-colors hover:bg-[var(--green)] hover:text-[var(--black)]";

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
          <Pixelated className="h-4 w-4">
            <GitHubIcon />
          </Pixelated>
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
          <Pixelated className="h-4 w-4">
            <LinkedInIcon />
          </Pixelated>
          linkedin
        </a>
      </li>
    </ul>
  );
}
