'use client'

import { Button, Modal, useModal } from '@payloadcms/ui'
import { BulkSurveyImport } from '../app/(frontend)/(app)/manage/surveys/import/BulkSurveyImport'

const modalSlug = 'bulk-survey-import'

export function SurveyAdminTools() {
  const { closeModal, openModal } = useModal()

  return (
    <>
      <Button
        buttonStyle="secondary"
        onClick={() => openModal(modalSlug)}
        size="small"
        type="button"
      >
        Import surveys
      </Button>
      <Modal slug={modalSlug} className="survey-import-modal">
        <div className="survey-import-modal__content">
          <div className="survey-import-modal__header">
            <div>
              <h2>Import surveys</h2>
              <p>Upload an XLSX workbook with one survey per worksheet.</p>
            </div>
            <Button buttonStyle="secondary" onClick={() => closeModal(modalSlug)} type="button">
              Close
            </Button>
          </div>
          <BulkSurveyImport />
        </div>
      </Modal>
    </>
  )
}
