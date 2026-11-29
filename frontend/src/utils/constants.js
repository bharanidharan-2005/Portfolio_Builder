export const SECTION_LABELS = {
    hero: "Hero",
    about: "About Me",
    education: "Education",
    skills: "Skills",
    projects_grid: "Projects",
    contact: "Contact",
    experience: "Experience",
    services: "Services",
    testimonials: "Testimonials",
    certifications: "Certifications",
    achievements: "Achievements",
    stats: "Statistics",
    blog: "Blog",
};

export const SECTION_ORDER_WEIGHTS = {
    hero: 10,
    about: 20,
    experience: 30,
    education: 40,
    skills: 50,
    projects_grid: 60,
    services: 70,
    certifications: 80,
    achievements: 85,
    testimonials: 90,
    stats: 100,
    blog: 110,
    contact: 120,
};

export const DEFAULT_BLOCK_DATA = {
    hero: { heading: "Your Name", subheading: "Professional Headline", description: "Building reliable products, systems, and engaging user experiences." },
    about: { title: "About Me", bio: "Write a concise summary about your background, core strengths, and goals." },
    education: { title: "Educational Background", schools: [{ institution: "University / Institute", degree: "B.S. in Computer Science", years: "2021 - 2025", score: "GPA: 3.8/4.0" }] },
    skills: { title: "Core Expertise", items: [{ name: "React", level: 85 }, { name: "Python", level: 88 }] },
    projects_grid: { title: "Showcase of Innovations", projects: [{ title: "Featured Project", category: "Full Stack", desc: "Describe the problem solved, architecture, and measurable outcome.", tags: ["React", "Django"], projectUrl: "", githubUrl: "" }] },
    contact: { title: "Get In Touch", text: "Let's connect — reach me via email or any of my channels below.", email: "", phone: "", linkedin: "", github: "" },
    experience: { title: "Work Experience", items: [{ title: "Software Engineer", company: "Company Name", dates: "2023 - Present", description: "Delivered production web features and improved service reliability." }] },
    services: { title: "Services & Offerings", items: [{ title: "Web Application Engineering", description: "End-to-end architecture, responsive UI, and REST APIs." }] },
    testimonials: { title: "Client Testimonials", items: [{ quote: "Consistently ships thoughtful, reliable engineering work on schedule.", name: "Alex Morgan", role: "Engineering Lead" }] },
    certifications: { title: "Certifications & Awards", items: [{ name: "Cloud Architecture Certification", issuer: "Accredited Provider", date: "2025" }] },
    achievements: { title: "Achievements & Honors", items: [{ title: "National Hackathon Finalist", issuer: "Tech Summit", date: "2025" }] },
    stats: { title: "By the Numbers", items: [{ metric: "15+", label: "Shipped Projects" }, { metric: "99.9%", label: "Uptime Target" }] },
    blog: { title: "Publications & Articles", articles: [{ title: "Engineering Scalable UI Architecture", publisher: "Tech Blog", date: "2025", link: "" }] }
};

export const DEFAULT_SHOWCASE_SECTIONS = [
    {
        id: "showcase-hero",
        section_type: "hero",
        order: 10,
        content_data: {
            heading: "BHARANIDHARAN MARIAPPAN",
            subheading: "FULL STACK DEVELOPER",
            liveUrl: "",
            linkedin: "https://linkedin.com",
            github: "https://github.com"
        }
    },
    {
        id: "showcase-about",
        section_type: "about",
        order: 20,
        content_data: {
            bio: "Final-year Computer Science Engineering student and Python Full-Stack Developer with hands-on experience building interactive web applications, scalable backends, and AI-powered interfaces."
        }
    },
    {
        id: "showcase-experience",
        section_type: "experience",
        order: 30,
        content_data: {
            items: [
                {
                    title: "Junior Full Stack Developer",
                    company: "Tech Innovations",
                    dates: "2023 - 2024",
                    description: "Developed modern responsive React interfaces, optimized Django REST APIs, and managed full-stack deployment pipelines."
                }
            ]
        }
    },
    {
        id: "showcase-education",
        section_type: "education",
        order: 40,
        content_data: {
            schools: [
                {
                    institution: "MOUNT ZION COLLEGE OF ENGINEERING",
                    degree: "B.E. COMPUTER SCIENCE AND ENGINEERING",
                    dates: "2021 - 2025"
                }
            ]
        }
    },
    {
        id: "showcase-skills",
        section_type: "skills",
        order: 50,
        content_data: {
            items: [
                { name: "Python", level: 90 },
                { name: "JavaScript", level: 85 },
                { name: "React", level: 85 },
                { name: "Django", level: 80 },
                { name: "HTML5 & CSS3", level: 90 },
                { name: "Tailwind CSS", level: 85 },
                { name: "REST APIs", level: 80 }
            ]
        }
    },
    {
        id: "showcase-projects",
        section_type: "projects_grid",
        order: 60,
        content_data: {
            title: "Showcase of Innovations",
            projects: [
                {
                    title: "Bharani's Bistro",
                    desc: "Interactive restaurant web platform with dynamic menu ordering, table booking, and real-time order tracking.",
                    tags: ["React", "Django", "Tailwind CSS"],
                    projectUrl: "",
                    githubUrl: "https://github.com"
                },
                {
                    title: "AuraBuild Portfolio Engine",
                    desc: "Intelligent portfolio builder with multi-agent layout generation, live canvas editing, and dynamic ATS resume export.",
                    tags: ["React", "Python", "Vite"],
                    projectUrl: "",
                    githubUrl: "https://github.com"
                }
            ]
        }
    },
    {
        id: "showcase-contact",
        section_type: "contact",
        order: 120,
        content_data: {
            text: "Let's connect — reach me via email or any of my channels below.",
            email: "bharanidharan2005@gmail.com",
            phone: "",
            linkedin: "https://linkedin.com",
            github: "https://github.com"
        }
    }
];

export const getRoleImage = (subheading) => {
    const role = (subheading || "").toLowerCase();
    if (role.includes('civil') || role.includes('construct') || role.includes('architect')) return 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1000&q=80';
    if (role.includes('design') || role.includes('art') || role.includes('ui/ux') || role.includes('ux')) return 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1000&q=80';
    if (role.includes('data') || role.includes('ai') || role.includes('machine learning') || role.includes('ml')) return 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80';
    if (role.includes('develop') || role.includes('software') || role.includes('engineer') || role.includes('program')) return 'https://images.unsplash.com/photo-1542831371-29b0f74f9713?auto=format&fit=crop&w=1000&q=80';
    return 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=80';
};

