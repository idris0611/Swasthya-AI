"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { Search, ExternalLink, MapPin } from "lucide-react"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import Link from "next/link"

export default function FindDoctor() {
  const [condition, setCondition] = useState("")
  const [location, setLocation] = useState("")
  const [apiResponse, setApiResponse] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleFindDoctors = async () => {
    if (!condition || !location) return alert("Please fill in both fields")
    setLoading(true)
    try {
      const res = await fetch("http://127.0.0.1:5000/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ condition, location }),
      })

      const data = await res.json()
      setApiResponse(data)
    } catch (error) {
      console.error("Error fetching doctors:", error)
      setApiResponse({ error: "Failed to fetch doctors. Please try again." })
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      {/* Search Section */}
      <div className="bg-black py-8 px-4 border-b border-gray-800 shadow-2xl">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
            Find Nearby Doctors
          </h1>

          <div className="flex flex-col md:flex-row gap-4 items-stretch max-w-4xl mx-auto">
            <input
              className="flex-1 px-4 py-3 rounded-lg bg-gray-900 text-white placeholder-gray-500 border border-gray-700 focus:border-blue-500 outline-none transition-all"
              placeholder="Health condition (e.g. Back Pain)"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            />
            <input
              className="flex-1 px-4 py-3 rounded-lg bg-gray-900 text-white placeholder-gray-500 border border-gray-700 focus:border-blue-500 outline-none transition-all"
              placeholder="City or Area"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <Button
              className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 font-semibold"
              onClick={handleFindDoctors}
              disabled={loading}
            >
              {loading ? "Searching..." : <><Search size={18} className="mr-2" /> Find Doctors</>}
            </Button>
          </div>
        </div>
      </div>

      {/* Results Section */}
      <main className="flex-grow bg-black px-4 py-12">
        <div className="max-w-6xl mx-auto">
          {apiResponse?.doctors ? (
            <div>
              <h2 className="text-xl font-medium mb-8 text-gray-400">Search Results</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {apiResponse.doctors
                  .split(/\n\n|---|_________________/)
                  .filter((block: string) => block.trim().length > 15)
                  .map((doctorBlock: string, index: number) => {
                    const info: any = {}
                    
                    // Improved parsing for AI text
                    doctorBlock.split("\n").forEach(line => {
                      const cleanLine = line.replace(/[*#]/g, "").trim()
                      if (cleanLine.includes(":")) {
                        const [key, ...valParts] = cleanLine.split(":")
                        info[key.trim().toLowerCase()] = valParts.join(":").trim()
                      }
                    })

                    // Smart Mapping
                    const getVal = (keys: string[]) => {
                      const found = Object.keys(info).find(k => keys.some(pk => k.includes(pk)))
                      return found ? info[found] : null
                    }

                    const name = getVal(["name", "doctor"])
                    const specialty = getVal(["specialization", "specialty", "type"])
                    const experience = getVal(["experience", "years"])
                    const fee = getVal(["fee", "consultation", "cost"])
                    const address = getVal(["location", "address", "clinic"])
                    const profileLink = getVal(["about", "profile", "link", "url"])

                    return (
                      <div key={index} className="bg-gray-900/50 border border-gray-800 rounded-xl p-6 flex flex-col hover:border-blue-500/50 transition-colors">
                        <h3 className="text-xl font-bold text-white mb-1">{name || "Doctor Details"}</h3>
                        <p className="text-blue-400 text-sm font-medium mb-4 uppercase tracking-wider">
                          {specialty || "General Practitioner"}
                        </p>

                        <div className="space-y-3 mb-6 flex-grow">
                          <div className="flex text-sm">
                            <span className="text-gray-500 w-24 shrink-0">Experience:</span>
                            <span className="text-gray-200">{experience || "N/A"}</span>
                          </div>
                          <div className="flex text-sm">
                            <span className="text-gray-500 w-24 shrink-0">Fees:</span>
                            <span className="text-emerald-400 font-medium">{fee || "TBD"}</span>
                          </div>
                          <div className="flex text-sm">
                            <MapPin size={16} className="text-gray-500 w-24 shrink-0 mr-1" />
                            <span className="text-gray-300 italic">{address || "Contact for location"}</span>
                          </div>
                        </div>

                        <Link
                          href={profileLink || "#"}
                          target={profileLink ? "_blank" : "_self"}
                          className={`mt-4 w-full py-2 rounded-lg text-center text-sm font-bold transition-all flex items-center justify-center gap-2 
                            ${profileLink 
                              ? "bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white" 
                              : "bg-gray-800 text-gray-500 cursor-not-allowed"}`}
                        >
                          {profileLink ? "View Full Profile" : "No Link Available"}
                          {profileLink && <ExternalLink size={14} />}
                        </Link>
                      </div>
                    )
                  })}
              </div>
            </div>
          ) : (
            <div className="py-20 text-center border-2 border-dashed border-gray-800 rounded-2xl">
              <div className="bg-gray-900 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="text-gray-600" />
              </div>
              <h3 className="text-gray-400 text-lg">
                {apiResponse?.error ? apiResponse.error : "Enter details above to see available doctors"}
              </h3>
            </div>
          )}
        </div>
      </main>

      <div className="bg-black py-8 border-t border-gray-900">
        <div className="max-w-6xl mx-auto px-4">
          <Button
            variant="ghost"
            className="text-gray-500 hover:text-white"
            onClick={() => router.push("/")}
          >
            ← Back to Dashboard
          </Button>
        </div>
      </div>

      <Footer />
    </div>
  )
}