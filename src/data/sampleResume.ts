import {
  DEFAULT_DRAWER_WIDTH,
  DEFAULT_PHOTO_TRANSFORM,
  DEFAULT_TEMPLATE_SETTINGS,
  ResumeDocument,
} from '../types/resume';

export const SAMPLE_RESUME: ResumeDocument = {
  profile: {
    cvHeaderLabel: 'CURRICULUM VITAE',
    headerFields: [
      {
        id: 'hf-name',
        label: 'Name',
        value: 'Liam Carter',
        bold: true,
        isName: true,
      },
      {
        id: 'hf-program',
        label: 'Degree',
        value: 'B.Tech in Computer Science and Engineering',
      },
      {
        id: 'hf-roll',
        label: 'Roll number',
        value: '22CS0000',
      },
      {
        id: 'hf-gender',
        label: 'Gender',
        value: 'Male',
      },
      {
        id: 'hf-dob',
        label: 'Date of Birth',
        value: '01 Jan 2004',
      },
      {
        id: 'hf-category',
        label: 'Category',
        value: 'General',
      },
      {
        id: 'hf-email',
        label: 'E-mail',
        value: 'liam.carter.demo@example.com',
      },
      {
        id: 'hf-contact',
        label: 'Contact',
        value: '+91 00000 00000',
      },
      {
        id: 'hf-address',
        label: 'Address',
        value: 'Sample Hostel Block, NIT Durgapur, West Bengal – 713209',
      },
      {
        id: 'hf-github',
        label: 'GitHub',
        value: 'github.com/liam-carter-demo',
      },
      {
        id: 'hf-linkedin',
        label: 'LinkedIn',
        value: 'linkedin.com/in/liam-carter-demo',
      },
    ],
    photoDataUrl: null,
    photoTransform: { ...DEFAULT_PHOTO_TRANSFORM },
  },
  education: {
    showEducation: true,
    heading: 'Educational Qualification:',
    graduationLabel: 'Graduation',
    graduationBullet: 'disc',
    schoolingLabel: 'Higher Secondary & Secondary',
    schoolingBullet: 'disc',
    semesters: [
      { sem: 1, sgpa: '8.60', cgpa: '8.60' },
      { sem: 2, sgpa: '8.75', cgpa: '8.68' },
      { sem: 3, sgpa: '8.80', cgpa: '8.72' },
      { sem: 4, sgpa: '8.90', cgpa: '8.76' },
      { sem: 5, sgpa: '9.05', cgpa: '8.82' },
      { sem: 6, sgpa: '8.95', cgpa: '8.84' },
      { sem: 7, sgpa: '—', cgpa: '—' },
      { sem: 8, sgpa: '—', cgpa: '—' },
    ],
    schoolRecords: [
      {
        id: 'class-12',
        year: '20XX',
        examination: 'Class XII',
        institutionBoard: 'Delhi Public School, Kolkata (CBSE)',
        score: '95.2%',
      },
      {
        id: 'class-10',
        year: '20XX',
        examination: 'Class X',
        institutionBoard: 'Delhi Public School, Kolkata (CBSE)',
        score: '96.4%',
      },
    ],
    notes: [],
  },
  settings: { ...DEFAULT_TEMPLATE_SETTINGS },
  totalPages: 2,
  drawerWidth: DEFAULT_DRAWER_WIDTH,
  sections: [
    {
      id: 'sec-achievements',
      title: 'Achievements',
      type: 'bullets',
      visible: true,
      page: 1,
      bullets: [
        {
          id: 'ach-1',
          bulletStyle: 'diamond4',
          text: 'Secured 99.6 percentile in JEE (Main) 2022 among 1M+ candidates nationwide.',
        },
        {
          id: 'ach-2',
          bulletStyle: 'diamond4',
          text: 'Finalist at National Student Hackathon 2025 (Top 10 out of 120+ participating teams).',
        },
        {
          id: 'ach-3',
          bulletStyle: 'diamond4',
          text: 'Solved 500+ algorithmic problems across coding platforms; rated Specialist in competitive programming contests.',
        },
        {
          id: 'ach-4',
          bulletStyle: 'diamond4',
          text: 'Recipient of the Institute Merit Scholarship for maintaining top 10% department standing.',
        },
      ],
    },
    {
      id: 'sec-experience',
      title: 'Work Experience / Internships',
      type: 'entries',
      visible: true,
      page: 1,
      entries: [
        {
          id: 'exp-1',
          title: 'Software Engineering Intern',
          subtitle: 'Acme Cloud Systems, Bengaluru',
          date: 'May 2026 – Jul 2026',
          link: '',
          githubUrl: '',
          websiteUrl: '',
          customLinks: [],
          boldTitle: true,
          bullets: [
            {
              id: 'exp-1-b1',
              bulletStyle: 'diamond4',
              text: 'Developed an asynchronous job-retry service using Go, Redis, and PostgreSQL, reducing failed background task deliveries by 38% across 10M daily jobs.',
            },
            {
              id: 'exp-1-b2',
              bulletStyle: 'diamond4',
              text: 'Built a React and TypeScript monitoring dashboard providing real-time queue latency charts and one-click retry controls for platform engineers.',
            },
            {
              id: 'exp-1-b3',
              bulletStyle: 'diamond4',
              text: 'Added automated integration tests and CI checks that cut release regression bugs by 45%.',
            },
          ],
        },
        {
          id: 'exp-2',
          title: 'Undergraduate Research Intern',
          subtitle: 'NIT Durgapur',
          date: 'Dec 2025 – Apr 2026',
          link: '',
          githubUrl: '',
          websiteUrl: '',
          customLinks: [],
          boldTitle: true,
          bullets: [
            {
              id: 'exp-2-b1',
              bulletStyle: 'diamond4',
              text: 'Implemented a lightweight distributed consensus simulation in C++ to benchmark leader-election recovery under simulated packet drops.',
            },
            {
              id: 'exp-2-b2',
              bulletStyle: 'diamond4',
              text: 'Prepared evaluation scripts and a technical report summarizing throughput trade-offs across 5-node and 9-node cluster topologies.',
            },
          ],
        },
      ],
    },
    {
      id: 'sec-projects',
      title: 'Projects',
      type: 'entries',
      visible: true,
      page: 1,
      isProjects: true,
      entries: [
        {
          id: 'proj-1',
          title: 'LogPulse — Distributed Log Monitor',
          subtitle: '',
          date: 'Jan 2026 – Mar 2026',
          link: '',
          githubUrl: 'github.com/liam-carter-demo/logpulse-demo',
          websiteUrl: 'logpulse-demo.example.com',
          customLinks: [],
          techStackLabel: 'Tech Stack',
          techStack: 'Go, React, ClickHouse',
          techStackEnabled: true,
          boldTitle: true,
          bullets: [
            {
              id: 'proj-1-b1',
              bulletStyle: 'diamond4',
              text: 'Built a log ingestion pipeline handling 10,000 events/sec with columnar ClickHouse storage and sub-200ms p95 search latency.',
            },
            {
              id: 'proj-1-b2',
              bulletStyle: 'diamond4',
              text: 'Designed an interactive React UI for live log tailing, error-rate spike alerts, and service-level filtering.',
            },
          ],
        },
        {
          id: 'proj-2',
          title: 'CampusSync — Academic Planner',
          subtitle: '',
          date: 'Aug 2025 – Nov 2025',
          link: '',
          githubUrl: 'github.com/liam-carter-demo/campussync-demo',
          websiteUrl: 'campussync-demo.example.com',
          customLinks: [],
          techStackLabel: 'Tech Stack',
          techStack: 'TypeScript, Node.js, PostgreSQL',
          techStackEnabled: true,
          boldTitle: true,
          bullets: [
            {
              id: 'proj-2-b1',
              bulletStyle: 'diamond4',
              text: 'Created a semester timetable, attendance tracker, and elective-clash detector supporting 500+ simulated student schedules.',
            },
            {
              id: 'proj-2-b2',
              bulletStyle: 'diamond4',
              text: 'Exposed REST APIs with role-based authentication and automated PDF schedule exports.',
            },
          ],
        },
      ],
    },
    {
      id: 'sec-skills',
      title: 'Skills Summary',
      type: 'keyValue',
      visible: true,
      page: 2,
      keyValues: [
        {
          id: 'sk-1',
          bulletStyle: 'diamond4',
          label: 'Languages',
          value: 'C++, TypeScript, JavaScript, Go, Python, SQL',
        },
        {
          id: 'sk-2',
          bulletStyle: 'diamond4',
          label: 'Web & Backend',
          value: 'React, Next.js, Node.js, Express, Tailwind CSS, REST APIs',
        },
        {
          id: 'sk-3',
          bulletStyle: 'diamond4',
          label: 'Databases & Tools',
          value: 'PostgreSQL, MongoDB, Redis, ClickHouse, Git, Docker, Linux',
        },
        {
          id: 'sk-4',
          bulletStyle: 'diamond4',
          label: 'Core Coursework',
          value: 'Data Structures & Algorithms, Operating Systems, DBMS, Computer Networks, OOP',
        },
      ],
    },
    {
      id: 'sec-por',
      title: 'Positions of Responsibility',
      type: 'entries',
      visible: true,
      page: 2,
      entries: [
        {
          id: 'por-1',
          title: 'General Secretary — Coding Club',
          subtitle: 'NIT Durgapur',
          date: 'Aug 2025 – Present',
          link: '',
          githubUrl: '',
          websiteUrl: '',
          customLinks: [],
          boldTitle: true,
          bullets: [
            {
              id: 'por-1-b1',
              bulletStyle: 'diamond4',
              text: 'Organized weekly DSA sessions, Git workshops, and mock coding rounds for 250+ undergraduate students.',
            },
            {
              id: 'por-1-b2',
              bulletStyle: 'diamond4',
              text: 'Coordinated a 30-member organizing team to host the annual inter-college hackathon with 400+ participants.',
            },
          ],
        },
        {
          id: 'por-2',
          title: 'Student Placement Coordinator',
          subtitle: 'Training and Placement Cell, NIT Durgapur',
          date: 'Jul 2025 – Present',
          link: '',
          githubUrl: '',
          websiteUrl: '',
          customLinks: [],
          boldTitle: true,
          bullets: [
            {
              id: 'por-2-b1',
              bulletStyle: 'diamond4',
              text: 'Facilitated scheduling, pre-placement talks, and interview coordination for 120+ graduating students.',
            },
          ],
        },
      ],
    },
    {
      id: 'sec-extra',
      title: 'Extracurricular Activities',
      type: 'bullets',
      visible: true,
      page: 2,
      bullets: [
        {
          id: 'ex-1',
          bulletStyle: 'disc',
          text: 'Problem setter and volunteer judge for campus-level programming contests with 600+ participants.',
        },
        {
          id: 'ex-2',
          bulletStyle: 'disc',
          text: 'Represented Sample Hostel Block in the Inter-Hall Badminton Tournament (2025).',
        },
        {
          id: 'ex-3',
          bulletStyle: 'disc',
          text: 'Weekend volunteer tutor teaching basic mathematics and computing skills to local school students.',
        },
      ],
    },
  ],
  inlineRuns: {
    'sec-bul-ach-1': [
      { text: 'Secured ' },
      { text: '99.6 percentile', bold: true },
      { text: ' in JEE (Main) 2022 among 1M+ candidates nationwide.' },
    ],
    'sec-bul-ach-2': [
      { text: 'Finalist at ' },
      { text: 'National Student Hackathon 2025', bold: true },
      { text: ' (Top 10 out of 120+ participating teams).' },
    ],
    'entry-bul-exp-1-b1': [
      {
        text: 'Developed an asynchronous job-retry service using Go, Redis, and PostgreSQL, reducing failed background task deliveries by ',
      },
      { text: '38%', bold: true },
      { text: ' across 10M daily jobs.' },
    ],
    'entry-bul-exp-1-b3': [
      {
        text: 'Added automated integration tests and CI checks that cut release regression bugs by ',
      },
      { text: '45%', bold: true },
      { text: '.' },
    ],
    'entry-bul-proj-1-b1': [
      { text: 'Built a log ingestion pipeline handling ' },
      { text: '10,000 events/sec', bold: true },
      {
        text: ' with columnar ClickHouse storage and sub-200ms p95 search latency.',
      },
    ],
    'entry-bul-proj-2-b1': [
      {
        text: 'Created a semester timetable, attendance tracker, and elective-clash detector supporting ',
      },
      { text: '500+ simulated student schedules', bold: true },
      { text: '.' },
    ],
  },
};
