export const SKILL_ROADMAPS = [
  {
    id: "dsa",
    name: "DSA",
    summary: "Build problem-solving speed for internship and placement rounds.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-4)",
        learn: "Arrays, strings, recursion, basic complexity analysis.",
        estimatedTime: "6-8 hrs/week",
        resources: [
          { title: "Striver A2Z DSA Sheet", url: "https://takeuforward.org/strivers-a2z-dsa-course/" },
          { title: "LeetCode Study Plan", url: "https://leetcode.com/studyplan/" },
        ],
      },
      {
        title: "Phase 2 (Weeks 5-8)",
        learn: "Linked lists, stacks, queues, hashing, binary search patterns.",
        estimatedTime: "8-10 hrs/week",
        resources: [
          { title: "NeetCode Patterns", url: "https://neetcode.io/practice" },
          { title: "GeeksforGeeks DSA", url: "https://www.geeksforgeeks.org/data-structures/" },
        ],
      },
      {
        title: "Phase 3 (Weeks 9-12)",
        learn: "Trees, graphs, dynamic programming, timed mock rounds.",
        estimatedTime: "10+ hrs/week",
        resources: [
          { title: "Codeforces Problemset", url: "https://codeforces.com/problemset" },
          { title: "Pramp Mock Interviews", url: "https://www.pramp.com/" },
        ],
      },
    ],
  },
  {
    id: "web-dev",
    name: "Web Dev",
    summary: "Go from fundamentals to production-grade full-stack projects.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-3)",
        learn: "HTML, CSS, JavaScript, responsive layouts, Git basics.",
        estimatedTime: "6-8 hrs/week",
        resources: [
          { title: "MDN Learn Web Development", url: "https://developer.mozilla.org/en-US/docs/Learn" },
          { title: "Git Handbook", url: "https://guides.github.com/introduction/git-handbook/" },
        ],
      },
      {
        title: "Phase 2 (Weeks 4-8)",
        learn: "React fundamentals, state management, component architecture.",
        estimatedTime: "8-10 hrs/week",
        resources: [
          { title: "React Docs", url: "https://react.dev/learn" },
          { title: "Frontend Mentor", url: "https://www.frontendmentor.io/challenges" },
        ],
      },
      {
        title: "Phase 3 (Weeks 9-12)",
        learn: "API integration, deployment, performance, project polish.",
        estimatedTime: "8-12 hrs/week",
        resources: [
          { title: "Vercel Docs", url: "https://vercel.com/docs" },
          { title: "Web Dev Simplified", url: "https://www.freecodecamp.org/news/tag/web-development/" },
        ],
      },
    ],
  },
  {
    id: "machine-learning",
    name: "Machine Learning",
    summary: "Build mathematical intuition and hands-on model building.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-4)",
        learn: "Python, NumPy, Pandas, basic probability and linear algebra.",
        estimatedTime: "7-9 hrs/week",
        resources: [
          { title: "Kaggle Learn", url: "https://www.kaggle.com/learn" },
          { title: "3Blue1Brown Linear Algebra", url: "https://www.3blue1brown.com/topics/linear-algebra" },
        ],
      },
      {
        title: "Phase 2 (Weeks 5-8)",
        learn: "Supervised learning, evaluation metrics, feature engineering.",
        estimatedTime: "8-10 hrs/week",
        resources: [
          { title: "Andrew Ng ML Specialization", url: "https://www.coursera.org/specializations/machine-learning-introduction" },
          { title: "Scikit-learn User Guide", url: "https://scikit-learn.org/stable/user_guide.html" },
        ],
      },
      {
        title: "Phase 3 (Weeks 9-12)",
        learn: "Mini end-to-end project, deployment basics, model reporting.",
        estimatedTime: "10+ hrs/week",
        resources: [
          { title: "Hugging Face Course", url: "https://huggingface.co/learn" },
          { title: "Weights & Biases Reports", url: "https://wandb.ai/site/articles" },
        ],
      },
    ],
  },
  {
    id: "app-development",
    name: "App Development",
    summary: "Learn to ship usable Android or cross-platform mobile apps.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-3)",
        learn: "UI fundamentals, mobile navigation, state and lifecycle basics.",
        estimatedTime: "6-8 hrs/week",
        resources: [
          { title: "Android Developers Training", url: "https://developer.android.com/courses" },
          { title: "Flutter Codelabs", url: "https://docs.flutter.dev/codelabs" },
        ],
      },
      {
        title: "Phase 2 (Weeks 4-7)",
        learn: "APIs, authentication, local storage, reusable components.",
        estimatedTime: "8-10 hrs/week",
        resources: [
          { title: "React Native Docs", url: "https://reactnative.dev/docs/getting-started" },
          { title: "Firebase Learn", url: "https://firebase.google.com/learn" },
        ],
      },
      {
        title: "Phase 3 (Weeks 8-12)",
        learn: "Performance, release pipeline, publishing checklist.",
        estimatedTime: "8-12 hrs/week",
        resources: [
          { title: "Google Play Console Help", url: "https://support.google.com/googleplay/android-developer" },
          { title: "App Store Connect Help", url: "https://developer.apple.com/help/app-store-connect/" },
        ],
      },
    ],
  },
  {
    id: "system-design",
    name: "System Design",
    summary: "Understand scale, tradeoffs, and architecture communication.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-3)",
        learn: "Foundations: latency, throughput, caching, CAP, load balancing.",
        estimatedTime: "5-7 hrs/week",
        resources: [
          { title: "System Design Primer", url: "https://github.com/donnemartin/system-design-primer" },
          { title: "ByteByteGo Newsletter", url: "https://blog.bytebytego.com/" },
        ],
      },
      {
        title: "Phase 2 (Weeks 4-7)",
        learn: "Design chat, feed, URL shortener, and storage-heavy systems.",
        estimatedTime: "7-9 hrs/week",
        resources: [
          { title: "High Scalability", url: "http://highscalability.com/" },
          { title: "Gaurav Sen YouTube", url: "https://www.youtube.com/@gkcs" },
        ],
      },
      {
        title: "Phase 3 (Weeks 8-10)",
        learn: "Mock interviews, drawing diagrams, explaining tradeoffs.",
        estimatedTime: "8 hrs/week",
        resources: [
          { title: "Excalidraw", url: "https://excalidraw.com/" },
          { title: "Interview Query System Design", url: "https://www.interviewquery.com/system-design" },
        ],
      },
    ],
  },
  {
    id: "devops",
    name: "DevOps",
    summary: "Master delivery pipelines, containers, and cloud deployment basics.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-4)",
        learn: "Linux, shell commands, networking basics, Git workflows.",
        estimatedTime: "6-8 hrs/week",
        resources: [
          { title: "Linux Journey", url: "https://linuxjourney.com/" },
          { title: "Atlassian Git Tutorials", url: "https://www.atlassian.com/git/tutorials" },
        ],
      },
      {
        title: "Phase 2 (Weeks 5-8)",
        learn: "Docker, CI/CD pipelines, environment management.",
        estimatedTime: "8-10 hrs/week",
        resources: [
          { title: "Docker Getting Started", url: "https://docs.docker.com/get-started/" },
          { title: "GitHub Actions Docs", url: "https://docs.github.com/actions" },
        ],
      },
      {
        title: "Phase 3 (Weeks 9-12)",
        learn: "Cloud basics, monitoring, deployment reliability.",
        estimatedTime: "8-10 hrs/week",
        resources: [
          { title: "AWS Skill Builder", url: "https://skillbuilder.aws/" },
          { title: "Kubernetes Basics", url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/" },
        ],
      },
    ],
  },
  {
    id: "core-cs",
    name: "Core CS (DBMS/OS/CN)",
    summary: "Build strong interview-ready fundamentals across core subjects.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-4)",
        learn: "DBMS basics, normalization, transactions, SQL practice.",
        estimatedTime: "6-8 hrs/week",
        resources: [
          { title: "SQLBolt", url: "https://sqlbolt.com/" },
          { title: "NPTEL DBMS", url: "https://nptel.ac.in/courses/106105175" },
        ],
      },
      {
        title: "Phase 2 (Weeks 5-8)",
        learn: "OS processes, threads, scheduling, memory, deadlocks.",
        estimatedTime: "7-9 hrs/week",
        resources: [
          { title: "Operating Systems: Three Easy Pieces", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/" },
          { title: "Gate Smashers OS", url: "https://www.youtube.com/@GateSmashers" },
        ],
      },
      {
        title: "Phase 3 (Weeks 9-12)",
        learn: "Computer networks, TCP/IP, HTTP, DNS, interview questions.",
        estimatedTime: "8 hrs/week",
        resources: [
          { title: "Computer Networking by Kurose", url: "https://gaia.cs.umass.edu/kurose_ross/online_lectures.htm" },
          { title: "GeeksforGeeks CN", url: "https://www.geeksforgeeks.org/computer-network-tutorials/" },
        ],
      },
    ],
  },
  {
    id: "competitive-programming",
    name: "Competitive Programming",
    summary: "Increase speed and pattern recognition for contests.",
    phases: [
      {
        title: "Phase 1 (Weeks 1-3)",
        learn: "C++/Java/Python templates, math basics, greedy strategy.",
        estimatedTime: "8 hrs/week",
        resources: [
          { title: "CP-Algorithms", url: "https://cp-algorithms.com/" },
          { title: "USACO Guide", url: "https://usaco.guide/" },
        ],
      },
      {
        title: "Phase 2 (Weeks 4-8)",
        learn: "Graph algorithms, data structures, binary search on answer.",
        estimatedTime: "8-12 hrs/week",
        resources: [
          { title: "Codeforces EDU", url: "https://codeforces.com/edu/courses" },
          { title: "CSES Problem Set", url: "https://cses.fi/problemset/" },
        ],
      },
      {
        title: "Phase 3 (Weeks 9-12)",
        learn: "Timed contests, virtual participation, post-contest analysis.",
        estimatedTime: "10+ hrs/week",
        resources: [
          { title: "Codeforces Contests", url: "https://codeforces.com/contests" },
          { title: "AtCoder", url: "https://atcoder.jp/" },
        ],
      },
    ],
  },
];