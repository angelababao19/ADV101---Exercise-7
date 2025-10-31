import Image from "next/image";

export default function Index() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--white-blue)] text-[var(--text-dark)]">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 md:px-16 py-4 bg-white shadow-sm border-b border-gray-100">
        <h1 className="text-2xl font-bold text-[var(--text-dark)]">TaskTrail</h1>
        <div className="hidden md:flex gap-8 font-medium text-[var(--muted)]">
          <a href="#features" className="hover:text-[var(--text-dark)]">Features</a>
          <a href="#about" className="hover:text-[var(--text-dark)]">About</a>
          <a href="#contact" className="hover:text-[var(--text-dark)]">Contact</a>
        </div>
        <div className="flex gap-3">
          <a
            href="/login"
            className="px-4 py-2 text-[var(--text-dark)] font-medium border border-gray-200 rounded-lg hover:bg-[var(--white-blue)] transition"
          >
            Login
          </a>
          <a
            href="/register"
            className="px-4 py-2 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium rounded-lg transition"
          >
            Get Started
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="flex flex-col md:flex-row items-center justify-between px-6 md:px-16 py-20 flex-1">
        <div className="md:w-1/2 space-y-6">
          <h2 className="text-4xl md:text-5xl font-extrabold leading-tight">
            Organize, Track, and <br />
            <span className="text-[var(--purple)]">Achieve More</span>
          </h2>
          <p className="text-[var(--muted)] text-lg max-w-lg">
            TaskTrail helps you stay on top of your projects — solo or with your team.
            Manage tasks, track deadlines, and visualize progress in one place.
          </p>
          <a
            href="/register"
            className="inline-block px-6 py-3 bg-[var(--purple)] hover:bg-[var(--blue)] text-white font-medium rounded-lg transition"
          >
            Start for Free
          </a>
        </div>

        {/* Hero Illustration Placeholder */}
        <div className="hidden md:block md:w-1/2">
        <div className="w-full h-72 bg-[var(--light-purple)] rounded-[var(--card-radius)] overflow-hidden shadow-lg">
          <Image
            src="/images/Dashboard.png"
            alt="Dashboard preview"
            width={600}
            height={400}
            className="object-contain w-full h-full p-4"
            priority
          />
        </div>
      </div>
      </section>

      {/* Features */}
      <section id="features" className="px-6 md:px-16 py-16 bg-white">
        <h3 className="text-3xl font-semibold text-center mb-10">Why TaskTrail?</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              title: "Stay Organized",
              desc: "Create projects, set priorities, and manage deadlines effortlessly.",
              color: "bg-[var(--light-purple)]",
            },
            {
              title: "Track Progress",
              desc: "Visualize your completion rates with clear progress tracking.",
              color: "bg-[var(--light-blue)]",
            },
            {
              title: "Collaborate Easily",
              desc: "Invite teammates or classmates to share projects and tasks.",
              color: "bg-[var(--light-pink)]",
            },
          ].map((f, i) => (
            <div
              key={i}
              className={`${f.color} p-6 rounded-[var(--card-radius)] shadow-sm border border-gray-100`}
            >
              <h4 className="text-xl font-semibold mb-2">{f.title}</h4>
              <p className="text-[var(--muted)]">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 text-center py-6 text-[var(--muted)]">
        © {new Date().getFullYear()} TaskTrail — Stay organized, stay productive.
      </footer>
    </div>
  );
}
