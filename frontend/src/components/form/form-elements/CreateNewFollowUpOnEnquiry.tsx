import React, { useEffect, useRef, useState } from "react";
import ModalCard from "@/components/common/ModalCard";
import Button from "@/components/ui/button/Button";
import { useCreateInitialFollowUp } from "@/hooks/useCreateInitialFollowUp";
import { setError } from "@/store/slices/enquirySlice";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { RootState } from "@/store";
import TextArea from "../input/TextArea";
import { DatePicker } from "@heroui/react";

interface CreateFollowUpModalProps {
  onClose: () => void;
  enquiryId: string;
  title: string;
}

interface FollowUpData {
  remark: string;
  scheduledAt: string;
}

export default function CreateNewFollowUpOnEnquiryModal({
  onClose,
  enquiryId,
  title,
}: CreateFollowUpModalProps) {
  const [remark, setRemark] = useState("");
  const [scheduledAt, setScheduledAt] = useState<string>("");
  const [errors, setErrors] = useState<Partial<FollowUpData>>({});
  // Option 2: callback style
  const { mutate: createInitialFollowUp } = useCreateInitialFollowUp();
  console.log("Creating follow-up for Enquiry ID:", enquiryId);

  const error = useSelector((state: RootState) => state.enquiry.error);

  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!error) return;

    toast.error(error);

    const timer = setTimeout(() => {
      dispatch(setError(null)); // ✅ Clear error after 3 sec
    }, 3000);

    return () => clearTimeout(timer);
  }, [error, dispatch]);

  const handleSubmit = async () => {
    const validationErrors: Partial<FollowUpData> = {};

    if (!remark.trim()) validationErrors.remark = "Remark is required.";
    if (!scheduledAt)
      validationErrors.scheduledAt = "Schedule time is required.";

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);

      // Optional: clear validation errors after 3 seconds
      setTimeout(() => setErrors({}), 2000);
      return;
    }

    try {
      const isoScheduledAt = new Date(scheduledAt).toISOString();

      console.log("Creating follow-up for Enquiry ID:", enquiryId);
      console.log("Remark:", remark);
      console.log("Scheduled At (ISO):", isoScheduledAt);

      await createInitialFollowUp({
        enquiryId,
        remark,
        scheduledAt: isoScheduledAt,
      });

      // Reset form and close modal
      setRemark("");
      setScheduledAt("");
      setErrors({});
      onClose();
    } catch (error) {
      console.error("Failed to create follow-up:", error);
      setErrors({ remark: "Failed to create follow-up. Please try again." });
    }
  };

  console.log("Creating follow-up for Enquiry ID:", enquiryId);

  return (
    <ModalCard title={title} oncloseModal={onClose}>
      <div className="space-y-6">
        <div>
          <label className="block pb-2 text-sm text-gray-700 dark:text-gray-300">
            Remark
          </label>
          <TextArea
            ref={firstInputRef}
            tabIndex={1}
            value={remark}
            className="w-full rounded border border-gray-300 px-3 py-2 pb-0 text-sm text-black placeholder:text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            onChange={(value) => setRemark(value)}
            rows={6}
            placeholder="Interview Follow-Up Schedule"
          />
          {errors.remark && (
            <p className="text-sm text-red-500">{errors.remark}</p>
          )}
        </div>

        <div>
          <label className="block pb-2 text-sm text-gray-700 dark:text-gray-300">
            Schedule At
          </label>
          <div className="relative w-full">
            <input
              tabIndex={2}
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full appearance-none rounded border border-gray-300 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder:text-gray-400"
            />
            {errors.scheduledAt && (
              <p className="pt-2 text-sm text-red-500">{errors.scheduledAt}</p>
            )}

            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-gray-500 dark:text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </span>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button size="sm" variant="outline" tabIndex={3} onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            tabIndex={4}
            onClick={handleSubmit}
          >
            Save Follow-Up
          </Button>
        </div>
      </div>
    </ModalCard>
  );
}
function dispatch(arg0: { payload: string | null; type: "enquiry/setError" }) {
  throw new Error("Function not implemented.");
}
