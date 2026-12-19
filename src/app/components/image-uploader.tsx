"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import axios from "axios";

export interface UploadResult {
  secure_url: string;
  public_id?: string;
}

export interface ImageUploaderHandle {
  /** Uploads the currently selected file (if any) and returns the final image URL. */
  uploadPendingFile: () => Promise<string>;
  /** Resets selected file, error, and preview state. */
  reset: () => void;
}

export interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  onFileSelect?: (file: File | null) => void;
  label?: string;
  className?: string;
  /** When true, uploads immediately on drop/select. When false, holds the file until `uploadPendingFile()` is called. */
  uploadOnSelect?: boolean;
  cloudName: string;
  uploadPreset: string;
}

async function postToCloudinary(
  file: File,
  cloudName: string,
  uploadPreset: string
): Promise<string> {
  if (!cloudName || !uploadPreset) {
    throw new Error("Missing CLOUDINARY_CLOUD_NAME or CLOUDINARY_UPLOAD_PRESET.");
  }

  const uploadData = new FormData();
  uploadData.append("file", file);
  uploadData.append("upload_preset", uploadPreset);

  const { data } = await axios.post<UploadResult>(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    uploadData
  );

  if (!data?.secure_url) {
    throw new Error("Cloudinary did not return a secure_url.");
  }

  return data.secure_url;
}

function revokeIfBlob(url: string) {
  if (url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

export const ImageUploader = forwardRef<ImageUploaderHandle, ImageUploaderProps>(
  function ImageUploader(
    {
      value = "",
      onChange,
      onFileSelect,
      label = "Image",
      className = "",
      uploadOnSelect = false,
      cloudName,
      uploadPreset,
    },
    ref
  ) {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string>(value);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [isDragActive, setIsDragActive] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const previewRef = useRef<string>(previewUrl);
    previewRef.current = previewUrl;

    useEffect(() => {
      if (!imageFile) {
        setPreviewUrl(value);
      }
    }, [value, imageFile]);

    useEffect(() => {
      return () => {
        revokeIfBlob(previewRef.current);
      };
    }, []);

    const setNextPreview = useCallback((nextUrl: string) => {
      setPreviewUrl((prev) => {
        if (prev !== nextUrl) {
          revokeIfBlob(prev);
        }
        return nextUrl;
      });
    }, []);

    const reset = useCallback(() => {
      setUploadError("");
      setImageFile(null);
      onFileSelect?.(null);
      setNextPreview("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }, [onFileSelect, setNextPreview]);

    const uploadPendingFile = useCallback(async (): Promise<string> => {
      if (!imageFile) {
        return value;
      }

      setUploading(true);
      setUploadError("");
      try {
        const uploadedUrl = await postToCloudinary(
          imageFile,
          cloudName,
          uploadPreset
        );
        onChange(uploadedUrl);
        setImageFile(null);
        onFileSelect?.(null);
        setNextPreview(uploadedUrl);
        return uploadedUrl;
      } catch (err: unknown) {
        const message =
          (axios.isAxiosError(err) && err.response?.data?.error?.message) ||
          (err instanceof Error && err.message) ||
          "Failed to upload image.";
        setUploadError(message);
        throw err;
      } finally {
        setUploading(false);
      }
    }, [cloudName, imageFile, onChange, onFileSelect, setNextPreview, uploadPreset, value]);

    useImperativeHandle(
      ref,
      () => ({
        uploadPendingFile,
        reset,
      }),
      [uploadPendingFile, reset]
    );

    const handleFile = useCallback(
      async (file?: File) => {
        if (!file) return;

        if (!file.type.startsWith("image/")) {
          setUploadError("Please select a valid image file.");
          return;
        }

        setUploadError("");
        setImageFile(file);
        onFileSelect?.(file);
        setNextPreview(URL.createObjectURL(file));

        if (uploadOnSelect) {
          setUploading(true);
          try {
            const uploadedUrl = await postToCloudinary(
              file,
              cloudName,
              uploadPreset
            );
            onChange(uploadedUrl);
            setImageFile(null);
            onFileSelect?.(null);
            setNextPreview(uploadedUrl);
          } catch (err: unknown) {
            const message =
              (axios.isAxiosError(err) && err.response?.data?.error?.message) ||
              (err instanceof Error && err.message) ||
              "Failed to upload image.";
            setUploadError(message);
          } finally {
            setUploading(false);
          }
        }
      },
      [cloudName, onChange, onFileSelect, setNextPreview, uploadOnSelect, uploadPreset]
    );

    const handleDrop = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragActive(false);
        if (uploading) return;
        const file = e.dataTransfer.files?.[0];
        void handleFile(file);
      },
      [handleFile, uploading]
    );

    const handleClear = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        reset();
        onChange("");
      },
      [onChange, reset]
    );

    const dropzoneClasses = [
      "w-full border-2 border-dashed text-xs min-h-20 px-3 py-2 flex items-center justify-between gap-3 cursor-pointer rounded-lg transition",
      isDragActive ? "border-blue-500 bg-blue-50/40" : "",
      previewUrl && !uploadError ? "border-green-500" : "",
      uploadError ? "border-red-500" : "",
      uploading ? "opacity-60 cursor-wait" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={`w-full space-y-1.5 ${className}`.trim()}>
        {label && <p className="text-xs font-bold pl-0.5">{label} :</p>}

        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setIsDragActive(true);
          }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={handleDrop}
          className={dropzoneClasses}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={uploading}
            className="hidden"
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          <div className="flex items-center gap-3 min-w-0">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Upload preview"
                className="h-12 w-12 rounded-md object-contain border bg-white p-0.5 shrink-0"
              />
            )}

            <div className="truncate">
              {uploading ? (
                <p className="font-medium text-slate-700">
                  Uploading to Cloudinary...
                </p>
              ) : imageFile ? (
                <p className="text-green-600 font-medium truncate">
                  {imageFile.name} (Ready)
                </p>
              ) : value ? (
                <p className="text-green-600 font-medium truncate">
                  Image is Added
                </p>
              ) : isDragActive ? (
                <p>Drop the file here...</p>
              ) : (
                <p>
                  Drag &amp; drop a file here, or{" "}
                  <span className="underline text-blue-500 font-semibold">
                    Browse
                  </span>
                </p>
              )}
            </div>
          </div>

          {(previewUrl || value) && !uploading && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs text-red-600 hover:underline shrink-0 cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>

        {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
      </div>
    );
  }
);