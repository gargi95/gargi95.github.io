// ---------------------------------------------------------------
// PROJECTS, CERTIFICATES AND BLOG POSTS: this is the only file you need to edit.
//
// Copy an example, remove the leading slashes, change the text.
// Newest first. Leave out any line you don't need (such as demo).
// Projects and Certificates stay hidden while they are empty. Each one appears,
// with its menu link, as soon as you add an entry.
// ---------------------------------------------------------------

window.CONTENT = {
  showEmptySections: false,

  projects: [
    // {
    //   title: "Project name",
    //   year: "2027",
    //   summary: "The question it answers, what you built, and what you found.",
    //   tools: "PyTorch, Captum",
    //   code: "https://github.com/gargi95/repository-name",
    //   demo: "https://gargi95.github.io/repository-name/",
    // },
  ],

  certificates: [
    // {
    //   title: "Certificate name",
    //   issuer: "Who issued it",
    //   date: "January 2027",
    //   link: "https://link-that-verifies-it",
    // },
  ],

  // Add a new post at the top of its list.
  blogs: [
    {
      name: "The Saffron Bridge",
      about: "My Substack",
      link: "https://thesaffronbridge.substack.com/",
      label: "Read or subscribe on Substack",
      posts: [
        { title: "The Machine Said No: Meena Aunty's Lesson in Ethical, Responsible and Explainable AI", date: "December 2026", link: "https://thesaffronbridge.substack.com/p/the-machine-said-no-meena-auntys" },
        { title: "Reading Atlas: a cozy, private map of everything you read", date: "December 2026", link: "https://thesaffronbridge.substack.com/p/reading-atlas-a-cozy-private-map" },
        { title: "The Algorithm at the Dinner Table: How Recommendation Systems Shape Our Lives Beyond the Screen", date: "December 2026", link: "https://thesaffronbridge.substack.com/p/the-algorithm-at-the-dinner-tablehow" },
      ],
    },
    {
      name: "AI Ireland",
      about: "Guest article",
      posts: [
        { title: "Explainable AI and the EU AI Act: Unlocking Trust and Compliance Before It's Too Late", date: "April 2025", link: "https://aiireland.ie/2025/04/11/explainable-ai-and-the-eu-ai-act-unlocking-trust-and-compliance-before-its-too-late/" },
      ],
    },
    {
      name: "Medium",
      about: "Earlier posts, 2017 to 2022",
      link: "https://gargigupta-tudublin.medium.com/",
      label: "See all posts on Medium",
      posts: [
        { title: "A Gentle Introduction to Explainable Artificial Intelligence (XAI)", date: "November 2021", link: "https://gargigupta-tudublin.medium.com/a-gentle-introduction-to-explainable-artificial-intelligence-xai-56ddc753b7aa" },
        { title: "Solving Simple Markov Process Numerical Using Python", date: "June 2019", link: "https://gargigupta-tudublin.medium.com/solving-simple-markov-process-numerical-using-python-20654589399e" },
        { title: "Introduction To Recommendation System", date: "January 2019", link: "https://gargigupta-tudublin.medium.com/introduction-to-recommendation-system-8a1bb43f93a" },
      ],
    },
  ],
};
