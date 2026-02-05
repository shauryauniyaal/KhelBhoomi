import { useState, useRef } from "react";

export const useMediaUpload = () => {
  const [imagePreview, setImagePreview] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const onImageClick = () => {
    imageInputRef.current?.click();
  };

  const onVideoClick = () => {
    videoInputRef.current?.click();
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
    setImageFile(file);
    return true;
  };

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoPreview(URL.createObjectURL(file));
    setVideoFile(file);
    return true;
  };

  const removeImage = () => {
    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setImagePreview(null);
    setImageFile(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const removeVideo = () => {
    if (videoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(videoPreview);
    }
    setVideoPreview(null);
    setVideoFile(null);
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const clearMedia = () => {
    if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    if (videoPreview?.startsWith("blob:")) URL.revokeObjectURL(videoPreview);
    setImagePreview(null);
    setVideoPreview(null);
    setImageFile(null);
    setVideoFile(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  return {
    imagePreview,
    videoPreview,
    imageFile,
    videoFile,
    imageUploading,
    videoUploading,
    setImageUploading,
    setVideoUploading,
    imageInputRef,
    videoInputRef,
    onImageClick,
    onVideoClick,
    handleImageChange,
    handleVideoChange,
    removeImage,
    removeVideo,
    clearMedia,
  };
};
