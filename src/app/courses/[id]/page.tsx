// این کد را جایگزین handleUpdateCourse کنید (خط ~133-230)

const handleUpdateCourse = async (data: Partial<{ title: string; description: string; category: string; level: 'Beginner' | 'Intermediate' | 'Advanced'; coverImage: File; }>) => {
  if (!course) return;
  
  try {
    const dataToUpdate: any = {};
    if (data.title) dataToUpdate.title = data.title;
    if (data.description) dataToUpdate.description = data.description;
    if (data.category) dataToUpdate.category = data.category;
    if (data.level) dataToUpdate.level = data.level;

    if (data.coverImage) {
      try {
        setUploadProgress(0);
        const folder = `courses/${course.id}`;

        // استفاده از signed upload
        const { getCloudinarySignature } = await import('@/app/actions/cloudinary');
        const { signature, timestamp } = await getCloudinarySignature(folder);

        if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || !process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY) {
          throw new Error('Cloudinary configuration is missing.');
        }

        const formData = new FormData();
        formData.append('file', data.coverImage);
        formData.append('folder', folder);
        formData.append('api_key', process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY);
        formData.append('signature', signature);
        formData.append('timestamp', timestamp.toString());

        const endpoint = `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`;
        
        const uploadResult = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          
          xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
              const percentComplete = (e.loaded / e.total) * 100;
              setUploadProgress(Math.round(percentComplete));
            }
          });

          xhr.addEventListener('load', () => {
            if (xhr.status === 200) {
              try {
                const response = JSON.parse(xhr.responseText);
                console.log('Upload successful:', response);
                resolve(response);
              } catch (error) {
                console.error('Parse error:', error);
                reject(new Error('Failed to parse Cloudinary response'));
              }
            } else {
              console.error('Upload failed:', xhr.status, xhr.responseText);
              reject(new Error(`Upload failed with status: ${xhr.status}`));
            }
          });

          xhr.addEventListener('error', (e) => {
            console.error('Network error:', e);
            reject(new Error('Network error during upload'));
          });

          xhr.open('POST', endpoint);
          xhr.send(formData);
        });

        dataToUpdate.coverImageUrl = uploadResult.secure_url;
        dataToUpdate.coverImagePublicId = uploadResult.public_id;

        // حذف تصویر قدیمی
        if (course.coverImagePublicId) {
          try {
            await deleteCloudinaryResource(course.coverImagePublicId);
          } catch (deleteError) {
            console.error('Failed to delete old image:', deleteError);
          }
        }
      } catch (uploadError) {
        console.error('Image upload error:', uploadError);
        throw uploadError;
      }
    }
    
    if (Object.keys(dataToUpdate).length === 0) {
      setShowEditDialog(false);
      return;
    }

    console.log('Updating Firestore with:', dataToUpdate);
    
    const courseDocRef = doc(db, 'courses', course.id);
    await updateDoc(courseDocRef, dataToUpdate);

    console.log('Firestore update successful');

    setCourse(prev => prev ? { ...prev, ...dataToUpdate } : null);
    await fetchCourse();
    
    toast({ title: t('toast.success'), description: t('coursePage.updateToastSuccess') });
    setShowEditDialog(false);

  } catch (error) {
    console.error('Update error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    toast({ 
      variant: 'destructive', 
      title: t('toast.error'), 
      description: `${t('coursePage.updateToastError')}: ${errorMessage}` 
    });
  } finally {
    setUploadProgress(null);
  }
};