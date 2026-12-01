'use client';

import { useEffect, useState } from 'react';

export interface LockNotification {
  id: string;
  tag: string;
  message: string;
  timeAgo: string;
}

export const LOCK_SCREEN_NOTIFICATIONS: LockNotification[] = [
  {
    id: 'edu',
    tag: 'Education',
    message: 'Christ University, Pune Lavasa. Computer Science student.',
    timeAgo: 'now',
  },
  {
    id: 'projects',
    tag: 'Projects',
    message: 'I built DevDebug AI with Next.js, TypeScript, Gemini API, and SpicyValley.',
    timeAgo: '2m',
  },
  {
    id: 'experience',
    tag: 'Experience',
    message: 'Interned at Indian Institute of Robotics, Suvidha Foundation, and Labmentix.',
    timeAgo: '5m',
  },
  {
    id: 'stack',
    tag: 'Stack',
    message: 'Full-stack web apps, AI agents, PostgreSQL, and AWS.',
    timeAgo: '8m',
  },
  {
    id: 'ping',
    tag: 'Contact',
    message: 'Email me at bhavyapandey446@gmail.com or find @PseudoBhavya on GitHub.',
    timeAgo: 'now',
  },
];

export const INTERNSHIP_HIGHLIGHTS = [
  {
    org: 'Indian Institute of Robotics',
    role: 'Full Stack & ML Intern',
    detail: 'Built web dashboards and ML data scripts for internal tools.',
  },
  {
    org: 'Suvidha Foundation',
    role: 'ML & Engineering Intern',
    detail: 'Built text classification tools and contributor web pages.',
  },
  {
    org: 'Labmentix',
    role: 'Full Stack Intern',
    detail: 'Built responsive Next.js and React pages alongside REST endpoints.',
  },
];

export const SHIPPED_BUILDS = [
  {
    name: 'DevDebug AI',
    stack: ['Next.js', 'TypeScript', 'Gemini API'],
    summary: 'I built a resume and portfolio review web app that checks each section and suggests edits.',
    url: 'https://github.com/PseudoBhavya/dev-debug-ai',
  },
  {
    name: 'SpicyValley',
    stack: ['Full Stack', 'Spring Boot', 'MySQL'],
    summary: 'I wrote a restaurant table booking and menu ordering web app for customers and staff.',
    url: 'https://github.com/PseudoBhavya',
  },
  {
    name: 'Accredian Clone',
    stack: ['React', 'Node.js', 'Tailwind CSS'],
    summary: 'I built a course discovery and referral flow with React and Node.js.',
    url: 'https://github.com/PseudoBhavya',
  },
];

export const CORE_STACK_ITEMS = [
  'Next.js',
  'TypeScript',
  'React',
  'Node.js',
  'PostgreSQL',
  'Gemini API',
  'AWS',
];

export const BHAVYA_EMAIL = 'bhavyapandey446@gmail.com';

export function useIstClock() {
  const [now, setNow] = useState<{ time24: string; time12: string; dateStr: string }>({
    time24: '--:--',
    time12: '--:--',
    dateStr: 'Pune IST',
  });

  useEffect(() => {
    const update = () => {
      const d = new Date();
      const time24 = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(d);

      const time12 = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
        .format(d)
        .replace(/\s?(am|pm)/i, '');

      const datePart = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }).format(d);

      setNow({
        time24,
        time12,
        dateStr: `${datePart} IST`,
      });
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  return now;
}
