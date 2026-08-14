// TikTok Content Posting API v2
// Docs: https://developers.tiktok.com/doc/content-posting-api-get-started
export async function postToTikTok(
  videoBlob: Blob,
  accessToken: string,
  caption = 'Made with BounceSync 🎱',
): Promise<{ postId: string }> {
  // Step 1: Initialize upload
  const initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      post_info: {
        title: caption,
        privacy_level: 'PUBLIC_TO_EVERYONE',
        disable_duet: false,
        disable_comment: false,
        disable_stitch: false,
      },
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: videoBlob.size,
        chunk_size: videoBlob.size,
        total_chunk_count: 1,
      },
    }),
  })

  if (!initRes.ok) {
    const err = await initRes.json()
    throw new Error(`TikTok init failed: ${JSON.stringify(err)}`)
  }

  const { data } = await initRes.json()
  const { publish_id, upload_url } = data

  // Step 2: Upload video
  await fetch(upload_url, {
    method: 'PUT',
    headers: {
      'Content-Range': `bytes 0-${videoBlob.size - 1}/${videoBlob.size}`,
      'Content-Type': 'video/mp4',
    },
    body: videoBlob,
  })

  return { postId: publish_id }
}

// Instagram Graph API — Reels upload
// Docs: https://developers.facebook.com/docs/instagram-api/guides/reels
export async function postToInstagram(
  videoBlob: Blob,
  accessToken: string,
  igUserId: string,
  caption = 'Made with BounceSync 🎱',
): Promise<{ postId: string }> {
  // Step 1: Create media container
  const formData = new FormData()
  formData.append('media_type', 'REELS')
  formData.append('caption', caption)
  formData.append('access_token', accessToken)

  // Instagram requires a publicly accessible video URL, not a direct upload
  // For launch: generate a temp presigned URL from a storage bucket
  // Placeholder until storage is configured:
  throw new Error('Instagram posting requires a public video URL — configure Supabase Storage first')
}
