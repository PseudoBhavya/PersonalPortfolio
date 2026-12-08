'use client';

import { useEffect, useState } from 'react';

export interface ConnectPlatformApp {
  id: 'whatsapp' | 'mail' | 'github' | 'linkedin' | 'instagram' | 'phone';
  label: string;
  subtitle: string;
  href: string;
  external: boolean;
  iconSrc: string;
  badge?: number;
}

export const BHAVYA_EMAIL = 'bhavyapandey446@gmail.com';
export const BHAVYA_PHONE = '+91 8319549581';
export const BHAVYA_PHONE_TEL = 'tel:+918319549581';
export const BHAVYA_WHATSAPP_URL =
  'https://wa.me/918319549581?text=Hi%20Bhavya!%20I%20visited%20your%20portfolio.';

export const CONNECT_APPS: ConnectPlatformApp[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    subtitle: '+91 8319549581',
    href: BHAVYA_WHATSAPP_URL,
    external: true,
    iconSrc: '/images/phone/icon-whatsapp.jpg',
    badge: 3,
  },
  {
    id: 'mail',
    label: 'Mail',
    subtitle: BHAVYA_EMAIL,
    href: `mailto:${BHAVYA_EMAIL}?subject=${encodeURIComponent('Hello Bhavya')}`,
    external: false,
    iconSrc: '/images/phone/icon-mail.png',
    badge: 1,
  },
  {
    id: 'github',
    label: 'GitHub',
    subtitle: '@PseudoBhavya',
    href: 'https://github.com/PseudoBhavya',
    external: true,
    iconSrc: '/images/phone/icon-github.png',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    subtitle: 'in/bhavyapandey',
    href: 'https://www.linkedin.com/in/bhavyapandey',
    external: true,
    iconSrc: '/images/phone/icon-linkedin.png',
    badge: 2,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    subtitle: '@bhavya.pandey',
    href: 'https://instagram.com/bhavya.pandey',
    external: true,
    iconSrc: '/images/phone/icon-instagram.png',
    badge: 14,
  },
  {
    id: 'phone',
    label: 'Phone',
    subtitle: BHAVYA_PHONE,
    href: BHAVYA_PHONE_TEL,
    external: false,
    iconSrc: '/images/phone/icon-phone.png',
  },
];

export const INTERNSHIP_HIGHLIGHTS = [
  {
    org: 'Indian Institute of Robotics',
    role: 'Full Stack & ML Intern',
    detail: 'Built web dashboards and ML data scripts for internal engineering tools.',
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
    summary: 'AI resume, ATS scoring & portfolio feedback platform built in Next.js.',
    url: 'https://dev-debug-ai.vercel.app/',
  },
  {
    name: 'GravitasAI',
    stack: ['React', 'Node.js', 'PostgreSQL', 'Gemini API'],
    summary: 'Multi-agent workspace built at CIT Coimbatore 24-hour National Hackathon.',
    url: 'https://github.com/PseudoBhavya/GravitasAI',
  },
  {
    name: 'DilSeTadka',
    stack: ['React', 'Spring Boot', 'PostgreSQL', 'JWT'],
    summary: 'Full-stack restaurant ordering, table & hotel booking platform with admin portal.',
    url: 'https://github.com/PseudoBhavya/Dil_Sai_Tadka',
  },
  {
    name: 'Sorted',
    stack: ['Python', 'Flask', 'Streamlit', 'OpenCV'],
    summary: 'Interactive algorithm visualization & computer-vision learning suite.',
    url: 'https://github.com/PseudoBhavya/sorted',
  },
  {
    name: 'CubeSnap',
    stack: ['Flutter', 'Dart', 'Kociemba'],
    summary: 'Interactive 3D Rubik’s Cube solver with timer history and move playback.',
    url: 'https://github.com/PseudoBhavya/cubesnap',
  },
  {
    name: 'NexusBridge',
    stack: ['Next.js', 'FastAPI', 'PostgreSQL', 'Docker'],
    summary: 'Customer feedback intake & analytics dashboard.',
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
