"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Edit, RefreshCw, Trash, Users, Plus } from "lucide-react"

import Navbar from "@/components/navbar"
import Sidebar from "@/components/sidebar"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import CustomTable from "@/components/custom-table"
import SystemInitializingOverlay from "@/components/loading"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import DynamicFormItem from "@/components/ui/dynamic-form"

interface ProfileRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  linkedin: string;
  educations: Array<Record<string, string>>;
  experiences: Array<Record<string, string>>;
  certificates: Array<Record<string, string>>;
  template: string;
  [key: string]: unknown;
}

export default function Profiles() {
  const [isLoading, setIsLoading] = useState(true)
  const [selectedRow, setSelectedRow] = useState<ProfileRow | null>(null)
  const [openDialog, setOpenDialog] = useState(false)
  const [profiles, setProfiles] = useState<ProfileRow[]>([])

  const columns = [
    {
      header: "NO",
      accessorKey: "no",
      cell: (_row: Record<string, unknown>, index: number) => index + 1,
    },
    { header: "First Name", accessorKey: "first_name" },
    { header: "Last Name", accessorKey: "last_name" },
    { header: "Email", accessorKey: "email" },
    {
      header: "Action",
      accessorKey: "action",
      cell: (row: Record<string, unknown>) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => handleEditClick(row as unknown as ProfileRow)} className="h-8 w-8 p-0 border-slate-700/50 text-cyan-400 hover:bg-slate-800/50 hover:text-cyan-300">
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleDeleteClick(row.id as string)} className="h-8 w-8 p-0 border-red-800/50 text-red-400 hover:bg-red-950/30 hover:text-red-300">
            <Trash className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  useEffect(() => {
    getProfiles()
  }, [])

  const getProfiles = async () => {
    setIsLoading(true)
    try {
      const res = await fetch("/api/profiles")
      if (res.ok) {
        const json = await res.json()
        setProfiles(json.data || json || [])
      }
    } catch (error) {
      console.error("Error getting profiles:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditClick = (row: ProfileRow) => {
    setSelectedRow({ ...row })
    setOpenDialog(true)
  }

  const handleDialogClose = () => {
    setOpenDialog(false)
    setSelectedRow(null)
  }

  const handleDeleteClick = async (profileId: string) => {
    if (!window.confirm("Are you sure you want to delete this profile?")) return
    setIsLoading(true)
    try {
      const res = await fetch(`/api/profiles/${profileId}`, { method: "DELETE" })
      if (res.ok) {
        setProfiles((prev) => prev.filter((p) => p.id !== profileId))
      }
    } catch (error) {
      console.error("Error deleting profile:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddItem = (itemType: string) => {
    const newItem =
      itemType === "experiences"
        ? { jobTitle: "", jobType: "", companyName: "", companyLocation: "", startDate: "", endDate: "" }
        : itemType === "educations"
          ? { universityName: "", universityDegree: "", universityLocation: "", startDate: "", gradDate: "" }
          : { certificateName: "", issuer: "", issDate: "", expDate: "" }

    setSelectedRow((prev) =>
      prev
        ? {
          ...prev,
          [itemType]: [...(prev[itemType as keyof ProfileRow] as Array<Record<string, string>> || []), newItem],
        }
        : null
    )
  }

  const handleRemoveItem = (itemType: string, indexToRemove: number) => {
    setSelectedRow((prev) =>
      prev
        ? {
          ...prev,
          [itemType]: (prev[itemType as keyof ProfileRow] as Array<Record<string, string>>)?.filter(
            (_: Record<string, string>, idx: number) => idx !== indexToRemove
          ),
        }
        : null
    )
  }

  const handleItemChange = (itemType: string, index: number, field: string, value: string) => {
    setSelectedRow((prev) =>
      prev
        ? {
          ...prev,
          [itemType]: (prev[itemType as keyof ProfileRow] as Array<Record<string, string>>)?.map(
            (item: Record<string, string>, idx: number) =>
              idx === index ? { ...item, [field]: value } : item
          ),
        }
        : null
    )
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRow) return
    setIsLoading(true)

    try {
      const res = await fetch(`/api/profiles/${selectedRow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: selectedRow.first_name,
          lastName: selectedRow.last_name,
          email: selectedRow.email,
          phone: selectedRow.phone,
          address: selectedRow.address,
          linkedin: selectedRow.linkedin,
          educations: selectedRow.educations,
          experiences: selectedRow.experiences,
          certificates: selectedRow.certificates,
          template: selectedRow.template,
        }),
      })

      if (res.ok) {
        const updatedProfile = await res.json()
        setProfiles((prev) =>
          prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p))
        )
        setOpenDialog(false)
        setSelectedRow(null)
      }
    } catch (error) {
      console.error("Error updating profile:", error)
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
          <div className="col-span-12 md:col-span-9 lg:col-span-10 min-h-[80vh]">
            <div className="grid gap-6">
              <Card className="bg-slate-900/50 border-slate-700/50 backdrop-blur-sm overflow-hidden">
                <CardHeader className="border-b border-slate-700/50 pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-slate-100 flex items-center">
                      <Users className="mr-2 h-5 w-5 text-cyan-500" />
                      Profiles
                    </CardTitle>
                    <Link href="/user/profile-create">
                      <Button
                        className="bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/20"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        New Profile
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <CustomTable columns={columns} data={profiles} rowsPerPage={20} />
                  <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                    <DialogContent className="!max-w-3xl w-full max-h-screen overflow-y-auto bg-slate-900 border-slate-700/50 text-slate-100">
                      <DialogHeader>
                        <DialogTitle className="text-slate-100">Edit profile</DialogTitle>
                        <DialogDescription className="text-slate-400">
                          Make changes to your profile here. Click save when you&apos;re done.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="grid grid-cols-12 gap-6">
                        <div className="space-y-2 col-span-6">
                          <Label htmlFor="edit-firstName" className="text-slate-300">First Name *</Label>
                          <Input
                            id="edit-firstName"
                            className="bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500"
                            value={selectedRow?.first_name || ""}
                            onChange={(e) => setSelectedRow((prev) => prev ? { ...prev, first_name: e.target.value } : null)}
                            placeholder="First Name"
                          />
                        </div>
                        <div className="space-y-2 col-span-6">
                          <Label htmlFor="edit-lastName" className="text-slate-300">Last Name *</Label>
                          <Input
                            id="edit-lastName"
                            className="bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500"
                            value={selectedRow?.last_name || ""}
                            onChange={(e) => setSelectedRow((prev) => prev ? { ...prev, last_name: e.target.value } : null)}
                            placeholder="Last Name"
                          />
                        </div>
                        <div className="space-y-2 col-span-6">
                          <Label htmlFor="edit-email" className="text-slate-300">Email *</Label>
                          <Input
                            id="edit-email"
                            className="bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500"
                            value={selectedRow?.email || ""}
                            onChange={(e) => setSelectedRow((prev) => prev ? { ...prev, email: e.target.value } : null)}
                            placeholder="Email"
                          />
                        </div>
                        <div className="space-y-2 col-span-6">
                          <Label htmlFor="edit-phone" className="text-slate-300">Phone *</Label>
                          <Input
                            id="edit-phone"
                            className="bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500"
                            value={selectedRow?.phone || ""}
                            onChange={(e) => setSelectedRow((prev) => prev ? { ...prev, phone: e.target.value } : null)}
                            placeholder="Phone"
                          />
                        </div>
                        <div className="space-y-2 col-span-6">
                          <Label htmlFor="edit-address" className="text-slate-300">Address *</Label>
                          <Input
                            id="edit-address"
                            className="bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500"
                            value={selectedRow?.address || ""}
                            onChange={(e) => setSelectedRow((prev) => prev ? { ...prev, address: e.target.value } : null)}
                            placeholder="Address"
                          />
                        </div>
                        <div className="space-y-2 col-span-6">
                          <Label htmlFor="edit-linkedin" className="text-slate-300">LinkedIn *</Label>
                          <Input
                            id="edit-linkedin"
                            className="bg-slate-800/50 border-slate-700/50 text-slate-200 placeholder:text-slate-500"
                            value={selectedRow?.linkedin || ""}
                            onChange={(e) => setSelectedRow((prev) => prev ? { ...prev, linkedin: e.target.value } : null)}
                            placeholder="LinkedIn URL"
                          />
                        </div>

                        {/* Dynamic Education */}
                        <div className="space-y-2 col-span-12">
                          <Label className="text-slate-300">Education</Label>
                          {selectedRow?.educations?.map((education: Record<string, string>, index: number) => (
                            <DynamicFormItem
                              key={index}
                              fields={["universityName", "universityDegree", "universityLocation", "enterDate", "gradDate"]}
                              item={education}
                              index={index}
                              itemType="educations"
                              handleItemChange={handleItemChange}
                              handleRemoveItem={handleRemoveItem}
                            />
                          ))}
                          <Button variant="outline" size="sm" onClick={() => handleAddItem("educations")} className="border-slate-700/50 text-cyan-400 hover:bg-slate-800/50 hover:text-cyan-300">
                            Add Education
                          </Button>
                        </div>

                        {/* Dynamic Experience */}
                        <div className="space-y-2 col-span-12">
                          <Label className="text-slate-300">Work Experience *</Label>
                          {selectedRow?.experiences?.map((experience: Record<string, string>, index: number) => (
                            <DynamicFormItem
                              key={index}
                              fields={["jobTitle", "jobType", "companyName", "companyLocation", "startDate", "endDate"]}
                              item={experience}
                              index={index}
                              itemType="experiences"
                              handleItemChange={handleItemChange}
                              handleRemoveItem={handleRemoveItem}
                            />
                          ))}
                          <Button variant="outline" size="sm" onClick={() => handleAddItem("experiences")} className="border-slate-700/50 text-cyan-400 hover:bg-slate-800/50 hover:text-cyan-300">
                            <Plus className="h-4 w-4 mr-1" /> Add Experience
                          </Button>
                        </div>

                        {/* Dynamic Certificates */}
                        <div className="space-y-2 col-span-12">
                          <Label className="text-slate-300">Certificates *</Label>
                          {selectedRow?.certificates?.map((certificate: Record<string, string>, index: number) => (
                            <DynamicFormItem
                              key={index}
                              fields={["certificateName", "issuer", "issDate", "expDate"]}
                              item={certificate}
                              index={index}
                              itemType="certificates"
                              handleItemChange={handleItemChange}
                              handleRemoveItem={handleRemoveItem}
                            />
                          ))}
                          <Button variant="outline" size="sm" onClick={() => handleAddItem("certificates")} className="border-slate-700/50 text-cyan-400 hover:bg-slate-800/50 hover:text-cyan-300">
                            Add Certificate
                          </Button>
                        </div>

                        <div className="space-y-4 col-span-12">
                          <Label className="text-slate-300">Resume Template</Label>
                          <Select
                            value={selectedRow?.template || ""}
                            onValueChange={(value) => setSelectedRow((prev) => prev ? { ...prev, template: value } : null)}
                          >
                            <SelectTrigger className="w-full bg-slate-800/50 border-slate-700/50 text-slate-200">
                              <SelectValue placeholder="Select a template" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 10 }, (_, i) => (
                                <SelectItem key={i + 1} value={(i + 1).toString()}>
                                  {`template${i + 1}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <DialogFooter>
                        <DialogClose asChild>
                          <Button variant="outline" onClick={handleDialogClose} className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50">Cancel</Button>
                        </DialogClose>
                        <Button type="button" onClick={handleUpdateProfile} className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white">Save</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
