import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { uploadFilesWorkflow } from "@medusajs/medusa/core-flows"
import { isValidImageUpload } from "../../../utils/image-upload"

type UploadedFile = {
  originalname: string
  mimetype: string
  buffer: Buffer
}

// Same storage flow as Medusa's core upload route, plus content sniffing: the
// declared multipart MIME type alone cannot prove that a file is an image.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const input = (req as unknown as { files?: UploadedFile[] }).files
  if (!input?.length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "No files were uploaded")
  }
  if (!input.every(isValidImageUpload)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Only valid JPEG, PNG, WebP or GIF pictures"
    )
  }

  const { result } = await uploadFilesWorkflow(req.scope).run({
    input: {
      files: input.map((f) => ({
        filename: f.originalname,
        mimeType: f.mimetype,
        content: f.buffer.toString("base64"),
        access: "public",
      })),
    },
  })
  res.status(200).json({ files: result })
}
