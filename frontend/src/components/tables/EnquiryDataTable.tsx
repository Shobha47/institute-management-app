import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import { useState } from "react";
import Badge from "../ui/badge/Badge";
import Image from "next/image";
import { useDispatch } from "react-redux";
import Button from "../ui/button/Button";
import { useFetchFollowUps } from "@/hooks/useFetchFollowUps";
import TimelineDatatable from "@/app/(admin)/(ui-elements)/timeline/TimelineComponent";
import { useCreateAdmission } from "@/hooks/useCreateAdmission";

import { PencilIcon, TaskIcon, TrashBinIcon } from "@/icons";
import CreateFollowUpModal from "../form/form-elements/CreateFollowUpModal";
import CreateNewFollowUpOnEnquiryModal from "../form/form-elements/CreateNewFollowUpOnEnquiry";
import CompleteFollowUpModal from "../form/form-elements/CompleteFollowUp";
import EnquiryDetails from "../ui/enquiry/EnquiryDetails";
import { addFollowUpsForEnquiry } from "@/store/slices/followUpSlice";
import { useFetchEnquiry } from "@/hooks/useGetEnquiries";

import { useFollowUp } from "@/hooks/useQueryFetchFollow";
import HoldEnquiryModal from "../form/form-elements/HoldEnquiryForm";
import LostEnquiryModal from "../form/form-elements/LostEnquiryForm";

import EditEnquiryForm from "../form/form-elements/EditEnquiryForm";
import { Tooltip } from "@heroui/react";
import ShowForRoles from "@/app/utils/ShowForRoles";

type FollowUpModalType =
  | "createNew"
  | "update"
  | "complete"
  | "hold"
  | "lost"
  | "editenquiry"
  | null;

type EnquiryDataTableProps = {
  enquiries: any[];
  loading: boolean;
  onSort: (field: string) => void;
  sortField: string;
  sortOrder: "asc" | "desc";
  onLeadStatus: (field: string) => void;
};

export default function EnquiryDataTable({
  enquiries,
  loading,
  onSort,
  onLeadStatus,
  sortField,
  sortOrder,
}: EnquiryDataTableProps) {
  const [showForm, setShowForm] = useState(false);
  const [showAdmissionForm, setShowAdmissionForm] = useState(false);
  const dispatch = useDispatch();
  const [followUpData, setFollowUpData] = useState<any>(null);
  const [enquiryDetail, setEnquiryDetail] = useState(false);
  const [selectedEnquiryData, setSelectedEnquiryData] = useState<any>(null); // You can strongly type this
  const [newEnquiry, setNewEnquiry] = React.useState({
    name: "",
    email: "",
    courseId: "",
    source: "",
    contact: "",
  });
  const [showModal, setShowModal] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalType, setModalType] = useState<FollowUpModalType>(null);
  const [selectedEnquiryId, setSelectedEnquiryId] = useState<string | null>(
    null,
  );
  const [selectedFollowUpId, setSelectedFollowUpId] = useState<string | null>(
    null,
  );
  const { mutate: fetchEnquiries, data } = useFetchEnquiry();
  const { followupDetails, isLoading, isError, refetch } =
    useFollowUp(selectedId);

  console.log("get All Query To search:", enquiries);
  console.log(
    "Get New UPDATED DETAILS Follow-Up data to Update Timeline COMPONENT:",
    followupDetails,
  );

  // Dispatch server-side fetch
  const handleSort = (field: string) => {
    const token = sessionStorage.getItem("token");
    if (!token) return;

    const order: "asc" | "desc" =
      sortField === field && sortOrder === "asc" ? "desc" : "asc";

    fetchEnquiries({
      token,
      sortField: field,
      sortOrder: order,
    });
  };

  const handleReopenEnquiry = (enquiry: any, status: "LOST" | "HOLD") => {
    setSelectedEnquiryId(enquiry.id);
    setSelectedEnquiryData(enquiry);
    setShowForm(true); // You can use this to show your EnquiryDetails or UpdateEnquiryModal
    console.log(`Reopening enquiry ${enquiry.name} as ${status}`);
  };

  const handleMarkAsWon = (enquiry: any) => {
    const token = sessionStorage.getItem("token");
    if (!token) return;

    // Here you would call a backend mutation to mark enquiry as converted
    admissionStudent(
      {
        token,
        id: enquiry.id,
        name: "",
        contact: "",
        courseId: "",
        batchId: "",
        admissionDate: "",
        feeAmount: "",
        paymentType: "",
        fatherName: "",
        dob: "",
        gender: "",
      },
      {
        onSuccess: () => {
          alert(`Enquiry for ${enquiry.name} marked as WON and converted.`);
          // Optionally refetch or remove from table
          fetchEnquiries({ token });
        },
        onError: (err) => {
          console.error(err);
          alert("Failed to mark enquiry as WON");
        },
      },
    );
  };

  const handleStatusChange = (id: string, status: "WON" | "LOST" | "HOLD") => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      console.error("No token found in sessionStorage");
      return;
    }

    // Find enquiry
    const enquiry = enquiries.find((e) => e.id === id);
    if (!enquiry) {
      console.error("No enquiry found for ID:", id);
      return;
    }

    if (status === "WON") {
      // ✅ Close enquiry permanently
      handleMarkAsWon(enquiry);
    } else if (status === "LOST" || status === "HOLD") {
      // 🔄 Reopen Enquiry modal (editable form)
      handleReopenEnquiry(enquiry, status);
    }
  };

  const handleCreateFollowUpForEnquiry = (enquiryId: string) => {
    setSelectedEnquiryId(enquiryId);
    setModalType("createNew");
  };

  const handleCreateFollowUpForFollowUp = (followUpId: string) => {
    setSelectedFollowUpId(followUpId);
    setModalType("update");
    refetch();
    console.log(
      "GetTing Follow Up Details After Creating Follow-Up Component Logic:",
      followupDetails,
    );
  };

  const handleCompleteFollowUpHandler = (EnqiuryId: string) => {
    setSelectedEnquiryId(EnqiuryId);
    setModalType("complete");
    console.log(
      "GetTing Follow Up Details After Completing Follow-Up Component Logic:",
      followupDetails,
    );
  };

  const handleHoldEnquiryHandler = (EnqiuryId: string) => {
    setSelectedEnquiryId(EnqiuryId);
    setModalType("hold");
    console.log(
      "GetTing Follow Up Details After Completing Follow-Up Component Logic:",
      followupDetails,
    );
  };

  const handleLostEnquiryHandler = (EnqiuryId: string) => {
    setSelectedEnquiryId(EnqiuryId);
    setModalType("lost");
    console.log(
      "GetTing Follow Up Details After Completing Follow-Up Component Logic:",
      followupDetails,
    );
  };

  const handleCloseModal = () => {
    setShowForm(false);
    setEnquiryDetail(false);
  };

  const { mutate: followUp, error, isSuccess, isPending } = useFetchFollowUps();
  const { mutate: admissionStudent } = useCreateAdmission();

  const handleFollowUp = (enquiryId: string) => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      console.error("No token found in sessionStorage");
      return;
    }

    setSelectedId(enquiryId);
    setSelectedEnquiryId(enquiryId);

    followUp(
      { token, id: enquiryId },
      {
        onSuccess: async (data) => {
          const followUps = data.followup || [];

          // Save to Redux
          dispatch(
            addFollowUpsForEnquiry({
              enquiryId,
              followUps,
            }),
          );

          await refetch();

          if (followUps.length > 0) {
            // Show the Timeline Modal if follow-ups exist
            setFollowUpData(followupDetails);
            setShowForm(true); // This triggers TimelineDatatable
            setModalType(null);
          } else {
            // Show Create Follow-Up Modal if no follow-ups
            setModalType("createNew");
          }
        },
      },
    );
  };

  const handleEditEnquiry = (item: any) => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      console.error("No token found in sessionStorage");
      return;
    }
    setSelectedEnquiryData(item);
    setModalType("editenquiry");
    setSelectedId(item.id);
    setSelectedEnquiryId(item.id);
  };

  console.log("get ModalType", modalType);
  console.log("get selectedEnquiryId", selectedEnquiryId);
  console.log("get selectedFollowUpId", selectedFollowUpId);
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="max-w-full overflow-x-auto">
        <div className="max-h-[500px] min-w-[1102px] overflow-y-auto">
          <Table>
            {/* Table Header */}
            <TableHeader className="dark:bg-gray-dark sticky top-0 z-30 border-b border-gray-100 bg-white dark:border-white/[0.05]">
              <TableRow>
                <TableCell
                  isHeader
                  className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  Enquires
                </TableCell>

                <TableCell
                  isHeader
                  className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  Email
                </TableCell>
                <TableCell
                  isHeader
                  className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  Course
                </TableCell>
                <TableCell
                  isHeader
                  className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  <button
                    type="button"
                    className="flex items-center gap-1"
                    onClick={() => onLeadStatus("leadStatus")}
                  >
                    Status
                    <span>
                      {sortField === "leadStatus" && sortOrder === "asc"
                        ? "▲"
                        : "▼"}
                    </span>
                  </button>
                </TableCell>
                <TableCell
                  isHeader
                  className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  <button
                    type="button"
                    className="flex items-center gap-1"
                    onClick={() => onSort("createdAt")}
                  >
                    Created At
                    <span>
                      {sortField === "createdAt" && sortOrder === "asc"
                        ? "▲"
                        : "▼"}
                    </span>
                  </button>
                </TableCell>
                <ShowForRoles allowedRoles={["ADMIN", "FACULTY"]}>
                  <TableCell
                    isHeader
                    className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                  >
                    Follow-Up
                  </TableCell>
                </ShowForRoles>
                <TableCell
                  isHeader
                  className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  Actions
                </TableCell>
                <TableCell
                  isHeader
                  className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  Update
                </TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {enquiries && enquiries.length > 0 ? (
                enquiries.map((item: any) => (
                  <TableRow key={item.id}>
                    <TableCell className="px-5 py-4 text-start sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 overflow-hidden rounded-full">
                          <Image
                            width={40}
                            height={40}
                            src="/images/user/user-21.jpg"
                            alt="/images/user/user-21.jpg"
                          />
                        </div>
                        <div>
                          <span className="text-theme-sm block font-medium text-gray-800 dark:text-white/90">
                            {item.name}
                          </span>
                          <span className="text-theme-xs block text-gray-500 dark:text-gray-400">
                            {new Date(item.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              },
                            )}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                      {item.email ? item.email : "-"}
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                      {item.course ? item.course : "-"}
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                      <Badge
                        size="sm"
                        color={
                          item.leadStatus === "COLD"
                            ? "primary"
                            : item.leadStatus === "HOT"
                              ? "error"
                              : item.leadStatus === "WARM"
                                ? "warning"
                                : item.leadStatus === "WON"
                                  ? "success"
                                  : item.leadStatus === "HOLD"
                                    ? "info"
                                    : "error"
                        }
                      >
                        {item.leadStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                      {/* {new Date(item.createdAt).toISOString().split("T")[0]} */}
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </TableCell>

                    <ShowForRoles allowedRoles={["ADMIN", "FACULTY"]}>
                      <TableCell className="text-theme-sm px-5 py-3 text-gray-500 dark:text-gray-400">
                        <Button
                          onClick={() => handleFollowUp(item.id)}
                          size="sm"
                          allowedRoles={["ADMIN", "FACULTY", "ACCOUNTANT"]} // 👈 hide for others
                          className="rounded bg-gray-800 px-5 py-2 text-sm text-white transition hover:bg-gray-900"
                        >
                          Follow-Up
                        </Button>
                      </TableCell>
                    </ShowForRoles>

                    <TableCell className="text-theme-sm px-5 py-3 text-gray-500 dark:text-gray-400">
                      <div className="flex gap-2">
                        {/* 🟢 WON Button */}
                        {/* <Button
                          size="sm"
                          className="rounded bg-green-500 px-3 py-2 text-white text-sm hover:bg-success"
                          disabled={item.leadStatus === "WON" || item.leadStatus === "WARM"}
                          onClick={() => handleCompleteFollowUpHandler(item.id)}
                        >
                          Won
                        </Button>

                        
                        <Button
                          size="sm"
                          className="rounded bg-red-500 px-3 py-2 text-white text-sm hover:bg-error"
                          disabled={item.leadStatus === "WON" || item.leadStatus === "WARM"}
                          onClick={() => handleLostEnquiryHandler(item.id)}
                        >
                          Lost
                        </Button>

                        
                        <Button
                          size="sm"
                          className="rounded bg-warning px-3 py-2 text-white text-sm hover:bg-yellow-400"
                          disabled={item.leadStatus === "WON" || item.leadStatus === "WARM"}
                          onClick={() => handleHoldEnquiryHandler(item.id)}
                        >
                          Hold
                        </Button> */}

                        <Tooltip
                          isDisabled={
                            item.leadStatus === "WON" ||
                            item.leadStatus === "WARM"
                          }
                          className="rounded bg-gray-600 text-[12px]"
                          content="WON"
                        >
                          <span
                            className={`text-lg text-green-800 active:opacity-50 dark:text-green-200 ${
                              item.leadStatus === "WON" ||
                              item.leadStatus === "WARM"
                                ? "pointer-events-none cursor-not-allowed opacity-50"
                                : "cursor-pointer"
                            }`}
                            onClick={() => {
                              if (
                                item.leadStatus === "WON" ||
                                item.leadStatus === "WARM"
                              )
                                return;
                              handleCompleteFollowUpHandler(item.id);
                            }}
                            aria-disabled={
                              item.leadStatus === "WON" ||
                              item.leadStatus === "WARM"
                            }
                          >
                            <TaskIcon />
                          </span>
                        </Tooltip>

                        <Tooltip
                          isDisabled={
                            item.leadStatus === "WON" ||
                            item.leadStatus === "WARM"
                          }
                          className="rounded bg-gray-600 text-[12px]"
                          color="danger"
                          content="HOLD"
                        >
                          <span
                            className={`text-lg text-yellow-600 active:opacity-50 dark:text-yellow-200 ${
                              item.leadStatus === "WON" ||
                              item.leadStatus === "WARM"
                                ? "pointer-events-none cursor-not-allowed opacity-50"
                                : "cursor-pointer"
                            }`}
                            onClick={() => {
                              if (
                                item.leadStatus === "WON" ||
                                item.leadStatus === "WARM"
                              )
                                return;
                              handleHoldEnquiryHandler(item.id);
                            }}
                            aria-disabled={
                              item.leadStatus === "WON" ||
                              item.leadStatus === "WARM"
                            }
                          >
                            <TrashBinIcon />
                          </span>
                        </Tooltip>

                        <Tooltip
                          isDisabled={
                            item.leadStatus === "WON" ||
                            item.leadStatus === "WARM"
                          }
                          className="rounded bg-gray-600 text-[12px]"
                          content="LOST"
                        >
                          <span
                            className={`text-lg text-red-600 active:opacity-50 dark:text-red-200 ${
                              item.leadStatus === "WON" ||
                              item.leadStatus === "WARM"
                                ? "pointer-events-none cursor-not-allowed opacity-50"
                                : "cursor-pointer"
                            }`}
                            onClick={() => {
                              if (
                                item.leadStatus === "WON" ||
                                item.leadStatus === "WARM"
                              )
                                return;
                              handleLostEnquiryHandler(item.id);
                            }}
                          >
                            <PencilIcon />
                          </span>
                        </Tooltip>
                      </div>
                    </TableCell>

                    <TableCell className="text-theme-sm px-5 py-3 text-gray-500 dark:text-gray-400">
                      <Tooltip
                        className="rounded bg-gray-600 text-[12px]"
                        content="Edit Enquiry"
                      >
                        <span
                          className={`text-lg text-gray-800 active:opacity-50 dark:text-gray-200 ${
                            item.leadStatus === "WON"
                              ? "pointer-events-none cursor-not-allowed opacity-50"
                              : "cursor-pointer"
                          }`}
                          onClick={() => {
                            if (
                              item.leadStatus === "WON" ||
                              item.leadStatus === "LOST"
                            )
                              return;
                            handleEditEnquiry(item);
                          }}
                          aria-disabled={
                            item.leadStatus === "WON" ||
                            item.leadStatus === "WARM"
                          }
                        >
                          <PencilIcon />
                        </span>
                      </Tooltip>
                    </TableCell>

                    {/* <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {item.leadStatus === "HOT" || item.leadStatus === "WARM" ? (
                        <Button
                          size="sm"
                          disabled={true}
                          className="rounded bg-yellow-600 px-4 py-2 text-white text-sm cursor-not-allowed"
                        >
                          Pending Follow-Up
                        </Button>
                      ) : item.isConverted === true ? (
                        <Button
                          size="sm"
                          disabled={true}
                          className="rounded bg-green-700 px-4 py-2 text-white text-sm cursor-not-allowed"
                        >
                          Admission Done
                        </Button>
                      ) : (
                        <Button
                          onClick={() => handleAdmission(item.id)}
                          size="sm"
                          className="rounded bg-gray-800 px-4 py-2 text-white text-sm hover:bg-gray-900 transition"
                        >
                          Admission
                        </Button>
                      )}
                    </TableCell> */}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-6 text-center text-gray-500 dark:text-gray-400"
                  >
                    No Enquiries found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* === Follow-Up Timeline modal === */}
      {showForm && followUpData && selectedId !== null && (
        <TimelineDatatable
          onClose={handleCloseModal} // Function to close timeline modal
          followUpData={followupDetails} // Pass follow-up data fetched from API
          enquiryId={selectedId} // Pass current enquiry ID (number, not null)
          onCreateFollowUpForEnquiry={handleCreateFollowUpForEnquiry}
          onCreateFollowUpForFollowUp={handleCreateFollowUpForFollowUp}
          onCompleteFollowUp={handleCompleteFollowUpHandler}
        />
      )}

      {modalType === "createNew" && selectedEnquiryId !== null && (
        <CreateNewFollowUpOnEnquiryModal
          enquiryId={selectedEnquiryId}
          title="Create Follow-Up"
          onClose={() => setModalType(null)}
        />
      )}

      {modalType === "editenquiry" && selectedEnquiryId !== null && (
        <EditEnquiryForm
          enquiryData={selectedEnquiryData}
          onCloseModal={() => setModalType(null)}
          courses={[]}
        />
      )}

      {modalType === "update" &&
        selectedFollowUpId !== null &&
        selectedEnquiryId !== null && (
          <CreateFollowUpModal
            enquiryId={selectedEnquiryId}
            followUpId={selectedFollowUpId}
            title="Create Next Follow-Up"
            onClose={() => setModalType(null)}
          />
        )}

      {modalType === "complete" && selectedEnquiryId !== null && (
        <CompleteFollowUpModal
          enquiryId={selectedEnquiryId}
          title="Complete Follow-Up"
          onClose={() => setModalType(null)}
        />
      )}

      {modalType === "hold" && selectedEnquiryId !== null && (
        <HoldEnquiryModal
          enquiryId={selectedEnquiryId}
          title="Hold Follow-Up"
          onClose={() => setModalType(null)}
        />
      )}

      {modalType === "lost" && selectedEnquiryId !== null && (
        <LostEnquiryModal
          enquiryId={selectedEnquiryId}
          title="Lost Follow-Up"
          onClose={() => setModalType(null)}
        />
      )}

      {selectedId !== null && enquiryDetail === true && (
        <EnquiryDetails onClose={handleCloseModal} enquiryId={selectedId} />
      )}
    </div>
  );
}
