import { PINKY_PROFILE_KNOWLEDGE } from './profile';
import { PINKY_EDUCATION_KNOWLEDGE } from './education';
import { PINKY_PROJECTS_KNOWLEDGE } from './projects';
import { PINKY_SKILLS_KNOWLEDGE } from './skills';
import { PINKY_EXPERIENCE_KNOWLEDGE } from './experience';
import { PINKY_ACHIEVEMENTS_KNOWLEDGE } from './achievements';
import { PINKY_INTERESTS_KNOWLEDGE } from './interests';
import { PINKY_LINKS_KNOWLEDGE } from './links';

export const PINKY_KNOWLEDGE_BUNDLE = {
  profile: PINKY_PROFILE_KNOWLEDGE,
  education: PINKY_EDUCATION_KNOWLEDGE,
  projects: PINKY_PROJECTS_KNOWLEDGE,
  skills: PINKY_SKILLS_KNOWLEDGE,
  experience: PINKY_EXPERIENCE_KNOWLEDGE,
  achievements: PINKY_ACHIEVEMENTS_KNOWLEDGE,
  interests: PINKY_INTERESTS_KNOWLEDGE,
  links: PINKY_LINKS_KNOWLEDGE,
} as const;

/**
 * Formats the server-side curated portfolio knowledge into a concise, structured
 * factual reference block for Gemini system instructions. Never exposed as a public endpoint.
 */
export function serializeKnowledgeForPrompt(): string {
  const { profile, education, projects, skills, experience, achievements, interests, links } =
    PINKY_KNOWLEDGE_BUNDLE;

  const projectLines = projects
    .map((p) => {
      const urls = [
        p.liveUrl ? `Live Demo: ${p.liveUrl}` : null,
        p.githubUrl ? `GitHub: ${p.githubUrl}` : null,
      ]
        .filter(Boolean)
        .join(' | ');
      const planned = p.plannedFeatures?.length
        ? `\n  Planned (NOT YET IMPLEMENTED): ${p.plannedFeatures.join(' ')}`
        : '';
      return `- ${p.name} (${p.tagline}) [${p.status}]
  Problem: ${p.problemStatement}
  Stack: ${p.stack.join(', ')}
  Implemented Features: ${p.implementedFeatures.join(' | ')}${planned}
  Bhavya's Contribution: ${p.bhavyaContribution}
  Links: ${urls || 'GitHub profile'}`;
    })
    .join('\n');

  const certs = education.certifications
    .map((c) => `- ${c.name} — ${c.issuer}${'verifyUrl' in c && c.verifyUrl ? ` (Verify: ${c.verifyUrl})` : ''}`)
    .join('\n');

  const internships = experience.internships
    .map((i) => `- ${i.role} at ${i.organization} (${i.period}): ${i.summary}`)
    .join('\n');

  const leadership = experience.leadership
    .map((l) => `- ${l.role} (${l.scope}): ${l.summary}`)
    .join('\n');

  const achList = achievements.map((a) => `- ${a.title} (${a.year}): ${a.summary}`).join('\n');

  return `=== VERIFIED PORTFOLIO KNOWLEDGE BASE (AUTHORITATIVE FOR BHAVYA PANDEY) ===

[PROFILE]
Name: ${profile.fullName}
Headline: ${profile.headline}
Location: ${profile.location}
Status: ${profile.roleStatus}
Summary: ${profile.background}
Career Goal: ${profile.careerDirection}

[EDUCATION & CURRENT COURSEWORK]
Degree: ${education.degree} — ${education.yearStatus}
University: ${education.university} (${education.location})
Core Subjects: ${education.coreSubjects.join(', ')}
Image Analytics & CV (In Progress): ${education.imageAnalyticsModulesInProgress.join(' | ')}
Certifications:
${certs}

[PROJECTS]
${projectLines}

[SKILLS & TECHNOLOGIES]
Frontend: ${skills.frontend.join(', ')}
Backend: ${skills.backend.join(', ')}
Mobile & Desktop: ${skills.mobileAndDesktop.join(', ')}
Languages: ${skills.languages.join(', ')}
Databases: ${skills.databases.join(', ')}
AI & Automation: ${skills.aiAndAutomation.join(', ')}
Image Processing & CV: ${skills.imageProcessingAndCv.join(', ')}
Python & Data: ${skills.pythonAndData.join(', ')}
Tools & Cloud: ${skills.toolsAndCloud.join(', ')}
Currently Learning: ${skills.currentlyLearning.join(', ')}

[INTERNSHIPS & LEADERSHIP]
Internships:
${internships}
Leadership:
${leadership}

[ACHIEVEMENTS]
${achList}

[INTERESTS]
Technical: ${interests.technicalInterests.join(', ')}
Personal: ${interests.personalInterests.join(', ')}

[PUBLIC LINKS & CONTACT]
Email: ${links.email}
Phone: ${links.phone}
GitHub: ${links.githubProfile}
LinkedIn: ${links.linkedinProfile}
Portfolio: ${links.portfolioUrl}`;
}
