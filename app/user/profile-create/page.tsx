"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Users, CornerDownLeft, Trash, Save } from "lucide-react"

import Navbar from "@/components/navbar"
import Sidebar from "@/components/sidebar"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import SystemInitializingOverlay from "@/components/loading"

export default function ProfileCreate() {
  const [isLoading, setIsLoading] = useState(true)
  const [experiences, setExperiences] = useState([
    { jobTitle: "", jobType: "", companyName: "", companyLocation: "", startDate: "", endDate: "" },
  ])
  const [educations, setEducations] = useState([
    { universityName: "", universityDegree: "", universityLocation: "", enterDate: "", gradDate: "" },
  ])
  const [certificates, setCertificates] = useState([{ certificateName: "", issuer: "", issDate: "", expDate: "" }])
  const [resumeTemplate, setResumeTemplate] = useState("")
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    linkedin: "",
  })

  const router = useRouter()

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target
    setFormData((prev) => ({ ...prev, [id]: value }))
  }

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 300)
    return () => clearTimeout(timer)
  }, [])

  // Experience handlers
  const handleAddExperience = () => {
    setExperiences([
      ...experiences,
      { jobTitle: "", jobType: "", companyName: "", companyLocation: "", startDate: "", endDate: "" },
    ])
  }

  const handleExperienceChange = (index: number, field: string, value: string) => {
    const updated = [...experiences]
    updated[index] = { ...updated[index], [field]: value }
    setExperiences(updated)
  }

  const handleRemoveExperience = (index: number) => {
    setExperiences(experiences.filter((_, i) => i !== index))
  }

  // Education handlers
  const handleAddEducation = () => {
    setEducations([
      ...educations,
      { universityName: "", universityDegree: "", universityLocation: "", enterDate: "", gradDate: "" },
    ])
  }

  const handleEducationChange = (index: number, field: string, value: string) => {
    const updated = [...educations]
    updated[index] = { ...updated[index], [field]: value }
    setEducations(updated)
  }

  const handleRemoveEducation = (index: number) => {
    setEducations(educations.filter((_, i) => i !== index))
  }

  // Certificate handlers
  const handleAddCertificate = () => {
    setCertificates([...certificates, { certificateName: "", issuer: "", issDate: "", expDate: "" }])
  }

  const handleCertificateChange = (index: number, field: string, value: string) => {
    const updated = [...certificates]
    updated[index] = { ...updated[index], [field]: value }
    setCertificates(updated)
  }

  const handleRemoveCertificate = (index: number) => {
    setCertificates(certificates.filter((_, i) => i !== index))
  }

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          experiences,
          educations,
          certificates,
          template: resumeTemplate,
        }),
      })

      if (res.ok) {
        router.push("/user/profiles")
      }
    } catch (error) {
      console.error("Error creating profile:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-slate-900 text-slate-100 relative overflow-hidden">
      {isLoading && <SystemInitializingOverlay />}
      <div className="container mx-auto p-4 relative z-10">
        <Navbar />
        <div className="grid grid-cols-12 gap-6">
          <Sidebar />
          <div className="col-span-12 md:col-span-9 lg:col-span-10">
            <div className="grid gap-6">
              <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm overflow-hidden">
                <CardHeader className="border-b border-slate-700/50 pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-slate-100 flex items-center">
                      <Users className="mr-2 h-5 w-5 text-cyan-500" />
                      Profile Create
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Link href="/user/profiles">
                        <Button variant="secondary" size="lg" className="h-8 w-12 cursor-pointer">
                          <CornerDownLeft className="h-6 w-6" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid grid-cols-12 gap-6">
                    <div className="space-y-2 col-span-6">
                      <Label htmlFor="firstName" className="text-slate-200">First Name *</Label>
                      <Input
                        id="firstName"
                        className="bg-slate-800/50 border-slate-700 text-slate-100"
                        value={formData.firstName}
                        onChange={handleFormChange}
                        placeholder="First Name"
                      />
                    </div>
                    <div className="space-y-2 col-span-6">
                      <Label htmlFor="lastName" className="text-slate-200">Last Name *</Label>
                      <Input
                        id="lastName"
                        className="bg-slate-800/50 border-slate-700 text-slate-100"
                        value={formData.lastName}
                        onChange={handleFormChange}
                        placeholder="Last Name"
                      />
                    </div>
                    <div className="space-y-2 col-span-6">
                      <Label htmlFor="email" className="text-slate-200">Email *</Label>
                      <Input
                        id="email"
                        className="bg-slate-800/50 border-slate-700 text-slate-100"
                        value={formData.email}
                        onChange={handleFormChange}
                        placeholder="Email"
                      />
                    </div>
                    <div className="space-y-2 col-span-6">
                      <Label htmlFor="phone" className="text-slate-200">Phone *</Label>
                      <Input
                        id="phone"
                        className="bg-slate-800/50 border-slate-700 text-slate-100"
                        value={formData.phone}
                        onChange={handleFormChange}
                        placeholder="Phone"
                      />
                    </div>
                    <div className="space-y-2 col-span-6">
                      <Label htmlFor="address" className="text-slate-200">Address *</Label>
                      <Input
                        id="address"
                        className="bg-slate-800/50 border-slate-700 text-slate-100"
                        value={formData.address}
                        onChange={handleFormChange}
                        placeholder="Address"
                      />
                    </div>
                    <div className="space-y-2 col-span-6">
                      <Label htmlFor="linkedin" className="text-slate-200">LinkedIn *</Label>
                      <Input
                        id="linkedin"
                        className="bg-slate-800/50 border-slate-700 text-slate-100"
                        value={formData.linkedin}
                        onChange={handleFormChange}
                        placeholder="LinkedIn"
                      />
                    </div>

                    {/* Dynamic Education */}
                    <div className="space-y-4 col-span-12">
                      <div className="space-y-2">
                        <Label className="text-slate-200">Education</Label>
                        {educations.map((item, index) => (
                          <div className="space-y-4 mb-8" key={index}>
                            <div className="grid grid-cols-2 gap-4">
                              <Input
                                value={item.universityName}
                                onChange={(e) => handleEducationChange(index, "universityName", e.target.value)}
                                className="bg-slate-800/50 border-slate-700 text-slate-100"
                                placeholder="University Name"
                              />
                              <Input
                                value={item.universityDegree}
                                onChange={(e) => handleEducationChange(index, "universityDegree", e.target.value)}
                                className="bg-slate-800/50 border-slate-700 text-slate-100"
                                placeholder="Degree"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <Input
                                value={item.universityLocation}
                                onChange={(e) => handleEducationChange(index, "universityLocation", e.target.value)}
                                className="bg-slate-800/50 border-slate-700 text-slate-100"
                                placeholder="Location"
                              />
                              <div className="grid grid-cols-2 gap-4">
                                <Input
                                  value={item.enterDate}
                                  onChange={(e) => handleEducationChange(index, "enterDate", e.target.value)}
                                  className="bg-slate-800/50 border-slate-700 text-slate-100"
                                  placeholder="Enter Date"
                                />
                                <Input
                                  value={item.gradDate}
                                  onChange={(e) => handleEducationChange(index, "gradDate", e.target.value)}
                                  className="bg-slate-800/50 border-slate-700 text-slate-100"
                                  placeholder="Graduation Date"
                                />
                              </div>
                            </div>
                            <div className="text-right">
                              <Button variant="destructive" size="sm" onClick={() => handleRemoveEducation(index)}>
                                <Trash className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <Button variant="outline" size="sm" onClick={handleAddEducation}>
                        Add Education
                      </Button>
                    </div>

                    {/* Dynamic Work Experience */}
                    <div className="space-y-4 col-span-12">
                      <div className="space-y-2">
                        <Label className="text-slate-200">Work Experience *</Label>
                        {experiences.map((item, index) => (
                          <div className="space-y-4 mb-8" key={index}>
                            <div className="grid grid-cols-2 gap-4">
                              <Input
                                value={item.jobTitle}
                                onChange={(e) => handleExperienceChange(index, "jobTitle", e.target.value)}
                                className="bg-slate-800/50 border-slate-700 text-slate-100"
                                placeholder="Job Title"
                              />
                              <Input
                                value={item.jobType}
                                onChange={(e) => handleExperienceChange(index, "jobType", e.target.value)}
                                className="bg-slate-800/50 border-slate-700 text-slate-100"
                                placeholder="Job Type"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <Input
                                value={item.companyName}
                                onChange={(e) => handleExperienceChange(index, "companyName", e.target.value)}
                                className="bg-slate-800/50 border-slate-700 text-slate-100"
                                placeholder="Company Name"
                              />
                              <Input
                                value={item.companyLocation}
                                onChange={(e) => handleExperienceChange(index, "companyLocation", e.target.value)}
                                className="bg-slate-800/50 border-slate-700 text-slate-100"
                                placeholder="Company Location"
                              />
                            </div>
                            <div className="grid grid-cols-12 gap-6">
                              <div className="col-span-5">
                                <Input
                                  value={item.startDate}
                                  onChange={(e) => handleExperienceChange(index, "startDate", e.target.value)}
                                  className="bg-slate-800/50 border-slate-700 text-slate-100"
                                  placeholder="Start Date"
                                />
                              </div>
                              <div className="col-span-5">
                                <Input
                                  value={item.endDate}
                                  onChange={(e) => handleExperienceChange(index, "endDate", e.target.value)}
                                  className="bg-slate-800/50 border-slate-700 text-slate-100"
                                  placeholder="End Date"
                                />
                              </div>
                              <div className="col-span-2 text-right">
                                <Button variant="destructive" size="sm" onClick={() => handleRemoveExperience(index)}>
                                  <Trash className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <Button variant="outline" size="sm" onClick={handleAddExperience}>
                        Add Work Experience
                      </Button>
                    </div>

                    {/* Dynamic Certificates */}
                    <div className="space-y-4 col-span-12">
                      <div className="space-y-2">
                        <Label className="text-slate-200">Certificates</Label>
                        {certificates.map((certificate, index) => (
                          <div className="space-y-4 mb-8" key={index}>
                            <Input
                              value={certificate.certificateName}
                              onChange={(e) => handleCertificateChange(index, "certificateName", e.target.value)}
                              className="bg-slate-800/50 border-slate-700 text-slate-100"
                              placeholder="Certificate Name"
                            />
                            <div className="text-right">
                              <Button variant="destructive" size="sm" onClick={() => handleRemoveCertificate(index)}>
                                <Trash className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <Button variant="outline" size="sm" onClick={handleAddCertificate}>
                        Add Certificate
                      </Button>
                    </div>

                    <div className="space-y-4 col-span-12">
                      <Label className="text-slate-200">Resume Template</Label>
                      <Select value={resumeTemplate} onValueChange={setResumeTemplate}>
                        <SelectTrigger className="w-full text-slate-200">
                          <SelectValue placeholder="Select a template" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">template1</SelectItem>
                          <SelectItem value="2">template2</SelectItem>
                          <SelectItem value="3">template3</SelectItem>
                          <SelectItem value="4">template4</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-6 right-6 z-50">
        <Button
          size="lg"
          className="h-14 w-14 rounded-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 shadow-lg shadow-cyan-500/25"
          onClick={handleCreateProfile}
        >
          <Save className="h-6 w-6" />
        </Button>
      </div>
    </div>
  )
}
