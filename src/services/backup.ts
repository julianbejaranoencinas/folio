import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { BackupImportCounts, exportBackupJson, importBackupJson } from '../db/repository';

function backupFileName(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp =
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `folio-backup-${stamp}.json`;
}

export async function shareBackupJson(): Promise<string> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Compartir archivos no está disponible en este dispositivo.');
  }
  const json = await exportBackupJson();
  const fileName = backupFileName();
  const uri = `${FileSystem.cacheDirectory ?? ''}${fileName}`;
  await FileSystem.writeAsStringAsync(uri, json, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(uri, {
    mimeType: 'application/json',
    dialogTitle: 'Respaldo de Folio (JSON)',
  });
  return fileName;
}

export async function pickAndImportBackup(): Promise<BackupImportCounts | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json'],
    copyToCacheDirectory: true,
  });
  if (picked.canceled || !picked.assets || picked.assets.length === 0) {
    return null;
  }
  const asset = picked.assets[0];
  const text = await FileSystem.readAsStringAsync(asset.uri, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return importBackupJson(text);
}
