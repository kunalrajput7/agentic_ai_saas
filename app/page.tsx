import Image from "next/image";

export default function LandingPage() {

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-gray-50/50 flex items-center justify-center">


      {/* Background Image */}

      <div className="absolute inset-0 -z-10 h-full w-full bg-white bg-[linear-gradient(to_right,#e5e5e5_1px,transparent_1px),linear-gradient(to_bottom,#e5e5e5_1px,transparent_1px)] bg-[size:6rem_4rem]" />

      <section className="w-full px-4 py-8 mx-auto max-w-7xl sm:px-6 lg:px-8 flex flex-col items-center space-y-10 text-center">

        {/* Hero Section */}

        <header className="space-y-6">
          <h1 className="text-5xl font-bold tracking-tight sm:text-7xl bg-gradient-to-r from-gray-400 via-gray-600  to-gray-900 bg-clip-text text-transparent">
            AI Agent Assistant
          </h1>
          <p className="max-w-[600px] text-lg text-gray-600 md:text-xl/relaxed xl:text-2xl/relaxed">
            Meet your Agentic AI chat companion that goes beyond conversation - it can actually get things done!
            <br />
            <span className="text-gray-400 text-sm">
              Powered by IBM&apos;s WxTools & your favourite LLM&apos;s.
            </span>
          </p>
        </header>
      </section>

    </main>
  )

}