<script setup lang="ts">
import { Button, FieldInput } from '@proj-airi/ui'
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useQQStore } from '../../stores/modules/qq'

const { t } = useI18n()
const qqStore = useQQStore()
const { emojiServerPort } = storeToRefs(qqStore)

const contexts = ref<{ name: string, imageCount: number }[]>([])
const selectedContext = ref<string>('')
const images = ref<{ name: string, url: string }[]>([])
const newContextName = ref('')
const isUploading = ref(false)

const apiUrl = computed(() => {
  if (!emojiServerPort.value)
    return null
  return `http://localhost:${emojiServerPort.value}`
})

async function fetchContexts() {
  if (!apiUrl.value)
    return
  try {
    const res = await fetch(`${apiUrl.value}/emojis`)
    if (!res.ok)
      throw new Error('Failed to fetch contexts')
    contexts.value = await res.json()
  }
  catch {
    toast.error(t('settings.pages.modules.messaging-qq.emoji-manager.failed-load-emojis'))
  }
}

async function fetchImages() {
  if (!apiUrl.value || !selectedContext.value)
    return
  try {
    const res = await fetch(`${apiUrl.value}/emojis`) // The API returns all contexts with images, but let's optimize if needed.
    // My API implementation returns everything in /emojis GET.
    // Let's refine API usage.
    // Wait, my API implementation:
    // GET /emojis -> [{ name, imageCount, images: [...] }]
    // So I already have images.

    const data = await res.json() as { name: string, imageCount: number, images: { name: string, url: string }[] }[]
    contexts.value = data.map(c => ({ name: c.name, imageCount: c.imageCount }))
    const current = data.find(c => c.name === selectedContext.value)
    images.value = (current?.images || []).map(img => ({
      ...img,
      url: `${apiUrl.value}/emojis/file?context=${encodeURIComponent(selectedContext.value)}&name=${encodeURIComponent(img.name)}`,
    }))
  }
  catch {
    // ignore
  }
}

async function createFolder() {
  if (!apiUrl.value || !newContextName.value.trim())
    return
  try {
    const res = await fetch(`${apiUrl.value}/emojis/folder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newContextName.value }),
    })
    if (!res.ok)
      throw new Error('Failed to create folder')
    toast.success(t('settings.pages.modules.messaging-qq.emoji-manager.folder-created'))
    newContextName.value = ''
    await fetchContexts()
  }
  catch {
    toast.error(t('settings.pages.modules.messaging-qq.emoji-manager.failed-create-folder'))
  }
}

async function handleFileUpload(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file || !apiUrl.value || !selectedContext.value) {
    target.value = ''
    return
  }

  isUploading.value = true
  try {
    const reader = new FileReader()
    reader.onload = async (e) => {
      const result = e.target?.result as string | undefined
      if (!result)
        return
      const base64 = result.split(',')[1]

      const res = await fetch(`${apiUrl.value}/emojis/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: selectedContext.value,
          name: file.name,
          data: base64,
        }),
      })

      if (!res.ok)
        throw new Error('Upload failed')
      toast.success(t('settings.pages.modules.messaging-qq.emoji-manager.image-uploaded'))
      await fetchImages()
    }
    reader.readAsDataURL(file)
  }
  catch {
    toast.error(t('settings.pages.modules.messaging-qq.emoji-manager.upload-failed'))
  }
  finally {
    isUploading.value = false
    target.value = ''
  }
}

async function deleteImage(name: string) {
  if (!apiUrl.value || !selectedContext.value)
    return

  try {
    const res = await fetch(`${apiUrl.value}/emojis`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: selectedContext.value,
        name,
      }),
    })
    if (!res.ok)
      throw new Error('Delete failed')
    toast.success(t('settings.pages.modules.messaging-qq.emoji-manager.image-deleted'))
    await fetchImages()
  }
  catch {
    toast.error(t('settings.pages.modules.messaging-qq.emoji-manager.failed-delete-image'))
  }
}

watch(emojiServerPort, (port) => {
  if (port)
    fetchContexts()
}, { immediate: true })

watch(selectedContext, () => {
  fetchImages()
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="!emojiServerPort" class="text-sm text-amber-600">
      {{ t('settings.pages.modules.messaging-qq.emoji-manager.server-not-connected') }}
    </div>

    <div v-else class="flex flex-col gap-4">
      <!-- Folder Management -->
      <div class="flex items-end gap-2">
        <FieldInput
          v-model="newContextName"
          :label="t('settings.pages.modules.messaging-qq.emoji-manager.new-context-folder.label')"
          :placeholder="t('settings.pages.modules.messaging-qq.emoji-manager.new-context-folder.placeholder')"
          class="flex-1"
        />
        <Button :label="t('settings.pages.modules.messaging-qq.emoji-manager.create-folder')" @click="createFolder" />
      </div>

      <!-- Folder Selection -->
      <div class="flex flex-wrap gap-2">
        <div
          v-for="ctx in contexts"
          :key="ctx.name"
          :class="[
            'cursor-pointer px-3 py-1 rounded-full border text-sm transition-colors',
            selectedContext === ctx.name
              ? 'bg-primary-100 border-primary-500 text-primary-700 dark:bg-primary-900/30 dark:text-primary-200'
              : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100 dark:bg-neutral-800 dark:border-neutral-700',
          ]"
          @click="selectedContext = ctx.name"
        >
          {{ ctx.name }} ({{ ctx.imageCount }})
        </div>
      </div>

      <!-- Image Management -->
      <div v-if="selectedContext" class="border border-neutral-200 rounded-lg bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
        <div class="mb-4 flex items-center justify-between">
          <h3 class="font-medium">
            {{ t('settings.pages.modules.messaging-qq.emoji-manager.images-in-context', { context: selectedContext }) }}
          </h3>
          <div class="relative">
            <input
              type="file"
              accept="image/png, image/jpeg, image/jpg, image/gif, image/webp"
              class="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
              :disabled="isUploading"
              @change="handleFileUpload"
            >
            <Button :label="isUploading ? t('settings.pages.modules.messaging-qq.emoji-manager.uploading') : t('settings.pages.modules.messaging-qq.emoji-manager.upload-image')" :disabled="isUploading" />
          </div>
        </div>

        <div v-if="images.length === 0" class="py-8 text-center text-sm text-neutral-500">
          {{ t('settings.pages.modules.messaging-qq.emoji-manager.no-images') }}
        </div>

        <div v-else class="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div
            v-for="img in images"
            :key="img.name"
            class="group relative aspect-square overflow-hidden border rounded-lg bg-neutral-100 dark:bg-neutral-800"
          >
            <!-- Since API returns file:// URLs which browser can't load from remote,
                 we might need the server to serve images via HTTP.
                 My server implementation serves JSON only.
                 I should update server to serve static files or return base64.
                 Or just serve files via /emojis/file?path=...

                 Let's stick to name display for now or update server to serve content.
            -->
            <div class="absolute inset-0 flex items-center justify-center break-all p-2 text-xs text-neutral-500">
              {{ img.name }}
            </div>

            <div class="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
              <button class="rounded bg-red-500 px-2 py-1 text-xs text-white" @click="deleteImage(img.name)">
                {{ t('settings.pages.modules.messaging-qq.emoji-manager.delete') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
