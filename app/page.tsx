import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";
// import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from 'lucide-react';

export default function LandingPage() {

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-gray-50/50 flex items-center justify-center">


      {/* Background Design */}

      <div className="absolute inset-0 -z-10 h-full w-full bg-white bg-[linear-gradient(to_right,#e5e5e5_1px,transparent_1px),linear-gradient(to_bottom,#e5e5e5_1px,transparent_1px)] bg-[size:6rem_4rem]" />

      <section className="w-full px-4 py-8 mx-auto max-w-7xl sm:px-6 lg:px-8 flex flex-col items-center space-y-10 text-center">

        {/* Hero Section */}

        <header className="space-y-6">
          <h1 className="text-5xl font-bold tracking-tight sm:text-7xl bg-gradient-to-r from-gray-400 via-gray-600  to-gray-900 bg-clip-text text-transparent pb-5">
            Agentic AI Assistant
          </h1>
          <p className="max-w-[600px] text-lg text-gray-600 md:text-xl/relaxed xl:text-2xl/relaxed">
            Meet your AI Agent chat companion that goes beyond conversation - it can actually get things done!
            <br />
            <span className="text-gray-400 text-sm">
              Powered by IBM&apos;s WxTools Framework & your favourite LLM&apos;s
            </span>
          </p>
        </header>

          {/* Arrow Right Button if already Signed In */}
          <SignedIn>
            <Link href="/dashboard">
              <button className="group relative inline-flex items-center justify-center px-8 py-3.5 text-base font-medium text-white bg-gradient-to-r from-gray-900 to-gray-800 rounded-full hover:from-gray-800 hover:to-gray-700 transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5">
              Get Started
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-0.5"/>
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-gray-900/20 to-gray-800/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity"/>
              </button>
            </Link>
          </SignedIn>

            {/* Sign In Button */}
          <SignedOut>
            <SignInButton mode="modal" fallbackRedirectUrl={"/dashboard"} forceRedirectUrl={"/dashboard"}>
              <button className="group relative inline-flex items-center justify-center px-8 py-3.5 text-base font-medium text-white bg-gradient-to-r from-gray-900 to-gray-700 rounded-full hover:from-gray-800 hover:to-gray-700 transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-0.5">
              Sign Up
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-0.5"/>
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-gray-900/20 to-gray-800/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity"/>
              </button>
            </SignInButton>
          </SignedOut>


          {/* Lastly we will add a feature grid to our landing page */}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-16 pb-8 max-w-3xl mx-auto">
          
          {
            [
              {title: "True Streaming", description: "Get real-time streamed resposes via Server-Sent Event Architecture."},
              {title: "Modern Tech", description: "Agentic Framework, LangGraph, Next.js, LLMs, Gen AI, Secure."},
              {title: "Smart Caching", description: "Prompt Caching slashes token costs and boosts response speed."},
            ].map(({title, description}) => (
              <div key={title} className="text-center">
                <div className="text-2xl font-semibold text-gray-900">
                  {title}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {description}
                </div>
              </div>
            ))}

          </div>

            {/* Footer Div */}
          <div className="flex flex-col sm:flex-col gap-1 sm:gap-2 text-sm text-gray-400 items-center">
          <span>
            Designed and Developed by{" "}
            <a
              href="https://kunalrajput.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 font-medium underline underline-offset-2 hover:text-blue-800 transition"
            >
              Kunal Rajput
            </a>
          </span>
          <span>
            Read{" "}
            <a
              href="https://github.com/kunalrajput7/agentic_ai_saas/blob/master/docs/Agentic_AI_Saas_Documentation.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 font-medium underline underline-offset-2 hover:text-blue-800 transition"
            >
              Documentation
            </a>
          </span>
        </div>

      </section>
    </main> 
  );
}