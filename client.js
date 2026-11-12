/**
 * Browser half of the host file-explorer bundle.
 *
 * The page opens from a left-sidebar entry and shows the machine's filesystem:
 * a directory listing with the entries' kinds and sizes, a preview pane for
 * text files, and a function bar that carries what the sidebar used to carry —
 * creating a file or a folder, searching the tree, reading the repository
 * status, and running a command. Every read crosses the Host/Client Remote
 * boundary through the namespace this half mounts, so the page never touches
 * the filesystem itself.
 *
 * The module contributes two slot entries: the sidebar button that opens the
 * panel, and the panel itself. Both are named by one panel id, which is how
 * the sidebar knows which main panel a button opens. While it is loaded the
 * shell's right panel is removed as well, because the page carries what that
 * panel used to carry.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-host-file-explorer',
  factory(require) {
    const React = require('react');
    const z = require('zod');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    /** The locale namespace this half's dictionary registers under. */
    const NS = 'hostFileExplorer';

    /** The panel id: the sidebar button and the main panel share it. */
    const PANEL_ID = 'host-files';

    /** The Remote namespace the Host half exposes. */
    const NAMESPACE = 'hostFiles';

    /**
     * The Cordis service key of that namespace.
     *
     * The mounted namespace is a service of its own, and the plugin that mounts
     * it cannot declare it as an inject: the service appears only after this
     * plugin's mount has run, so a fiber waiting for it would never wake up.
     * `ctx.get` reads a service straight from the shared store instead.
     */
    const NAMESPACE_KEY = `remote.${NAMESPACE}`;

    /**
     * The strings the page shows, one dictionary per language.
     *
     * Every visible string lives here and nowhere else: the panel asks the
     * locale service for a key, and the service resolves that key against the
     * active language's fallback chain, so a language that ships no dictionary
     * still reads English rather than showing a raw key.
     */
    const DICTIONARIES = {
      en: {
        'action.wrap': 'Wrap lines',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Drop to upload',
        'label.dropHint': 'The files land in the directory shown below.',
        'label.uploadingProgress': 'Uploading {done}/{total}…',
        'label.uploadSkipped': '{count} file(s) were already there.',
        'label.uploadRenamed': '{count} file(s) were saved under another name.',
        'label.detectedType': 'Type',
        'summary.files': 'Files',
        'summary.folders': 'Folders',
        'summary.totalSize': 'Total size',
        'summary.types': 'Largest file types',
        'summary.noExtension': 'no extension',
        'panel': 'Files',
        'page.title': 'Files',
        'page.intro': 'Browse the filesystem of the machine running this Harness.',
        'action.home': 'Home',
        'action.up': 'Up',
        'action.refresh': 'Refresh',
        'action.go': 'Open',
        'action.newFolder': 'New folder',
        'action.create': 'Create',
        'action.cancel': 'Cancel',
        'action.download': 'Download',
        'action.upload': 'Upload',
        'label.path': 'Path',
        'label.name': 'Name',
        'label.kind': 'Kind',
        'label.size': 'Size',
        'label.modified': 'Modified',
        'label.folderName': 'Folder name',
        'label.preview': 'Preview',
        'label.noPreview': 'Select a file to preview its contents.',
        'label.binary': 'This file is not text; no preview is available.',
        'label.truncated': 'Only the first part of this file is shown.',
        'label.imageFailed': 'This image could not be displayed.',
        'label.imageUnserved': 'This file holds an image, but the browser serves it by its name, so it cannot be shown here.',
        'label.tooLarge': 'This file is larger than one download may carry.',
        'label.uploadHint': 'Uploaded files are written into the directory shown below.',
        'label.uploadTooLarge': 'This file is larger than one upload may carry.',
        'label.uploaded': 'Uploaded {count} file(s).',
        'state.loading': 'Reading the directory…',
        'state.empty': 'This directory is empty.',
        'state.truncated': 'This directory holds more entries than are listed.',
        'state.uploading': 'Uploading…',
        'error.title': 'The directory could not be read.',
        'error.create': 'The directory could not be created.',
        'error.upload': 'The file could not be uploaded.',
        'action.newFile': 'New file',
        'action.search': 'Search',
        'action.sourceControl': 'Source control',
        'action.terminal': 'Terminal',
        'tab.list': 'Directory list',
        'action.rename': 'Rename',
        'action.properties': 'Properties',
        'action.delete': 'Delete',
        'action.openTerminalHere': 'Open terminal here',
        'action.copyRelative': 'Copy relative path',
        'action.copyAbsolute': 'Copy absolute path',
        'label.propertiesTitle': 'Properties',
        'label.relativePath': 'Relative path',
        'label.absolutePath': 'Absolute path',
        'label.copied': 'Copied to the clipboard.',
        'label.copyFailed': 'The text could not be copied.',
        'label.renameHint': 'Enter the new name for “{name}”.',
        'label.deleteTitle': 'Delete “{name}”?',
        'label.deleteHint': 'This cannot be undone.',
        'label.kindFile': 'File',
        'label.kindFolder': 'Folder',
        'action.close': 'Close',
        'label.newName': 'Name',
        'label.searchQuery': 'File name',
        'label.searchResults': 'Search results ({count})',
        'label.searchEmpty': 'No file matches.',
        'label.searchBack': 'Back to the folder',
        'label.gitBranch': 'Branch',
        'label.gitRepository': 'Repository',
        'label.gitChanges': 'Changes',
        'label.gitClean': 'The working tree has no change.',
        'label.command': 'Command',
        'label.commandHint': 'Runs in the folder shown above.',
        'state.searching': 'Searching…',
        'state.gitLoading': 'Reading the repository status…',
        'state.commandRunning': 'Running…',
        'error.git': 'The repository status could not be read.',
        'error.command': 'The command could not be run.',
        'error.createFile': 'The file could not be created.',
      },
      zh: {
        'action.wrap': '自动换行',
        'action.exportCsv': '导出 CSV',
        'action.exportJson': '导出 JSON',
        'label.dropTitle': '松开即可上传',
        'label.dropHint': '文件会写入下方显示的目录。',
        'label.uploadingProgress': '正在上传 {done}/{total}…',
        'label.uploadSkipped': '{count} 个文件已存在。',
        'label.uploadRenamed': '{count} 个文件以其他名称保存。',
        'label.detectedType': '类型',
        'summary.files': '文件',
        'summary.folders': '文件夹',
        'summary.totalSize': '总大小',
        'summary.types': '占用最多的文件类型',
        'summary.noExtension': '无扩展名',
        'panel': '文件',
        'page.title': '文件',
        'page.intro': '浏览运行本 Harness 的机器上的文件系统。',
        'action.home': '主目录',
        'action.up': '上一级',
        'action.refresh': '刷新',
        'action.go': '打开',
        'action.newFolder': '新建文件夹',
        'action.create': '创建',
        'action.cancel': '取消',
        'action.download': '下载',
        'action.upload': '上传',
        'label.path': '路径',
        'label.name': '名称',
        'label.kind': '类型',
        'label.size': '大小',
        'label.modified': '修改时间',
        'label.folderName': '文件夹名称',
        'label.preview': '预览',
        'label.noPreview': '选择一个文件以预览其内容。',
        'label.binary': '该文件不是文本，无法预览。',
        'label.truncated': '仅显示了该文件的前一部分内容。',
        'label.imageFailed': '无法显示该图片。',
        'label.imageUnserved': '该文件是一张图片，但浏览器按文件名提供它，因此无法在此显示。',
        'label.tooLarge': '该文件超过单次下载的大小上限。',
        'label.uploadHint': '上传的文件会写入下方显示的目录。',
        'label.uploadTooLarge': '该文件超过单次上传的大小上限。',
        'label.uploaded': '已上传 {count} 个文件。',
        'state.loading': '正在读取目录…',
        'state.empty': '该目录为空。',
        'state.truncated': '该目录的条目多于已列出的数量。',
        'state.uploading': '正在上传…',
        'error.title': '无法读取该目录。',
        'error.create': '无法创建该目录。',
        'error.upload': '无法上传该文件。',
        'action.newFile': '新建文件',
        'action.search': '搜索',
        'action.sourceControl': '源代码管理',
        'action.terminal': '终端',
        'tab.list': '目录列表',
        'action.rename': '重命名',
        'action.properties': '属性',
        'action.delete': '删除',
        'action.openTerminalHere': '终端打开本目录',
        'action.copyRelative': '复制相对路径',
        'action.copyAbsolute': '复制绝对路径',
        'label.propertiesTitle': '属性',
        'label.relativePath': '相对路径',
        'label.absolutePath': '绝对路径',
        'label.copied': '已复制到剪贴板。',
        'label.copyFailed': '无法复制文本。',
        'label.renameHint': '输入“{name}”的新名称。',
        'label.deleteTitle': '删除“{name}”？',
        'label.deleteHint': '此操作无法撤销。',
        'label.kindFile': '文件',
        'label.kindFolder': '文件夹',
        'action.close': '关闭',
        'label.newName': '名称',
        'label.searchQuery': '文件名',
        'label.searchResults': '搜索结果（{count}）',
        'label.searchEmpty': '没有匹配的文件。',
        'label.searchBack': '返回目录',
        'label.gitBranch': '分支',
        'label.gitRepository': '仓库',
        'label.gitChanges': '变更',
        'label.gitClean': '工作区没有变更。',
        'label.command': '命令',
        'label.commandHint': '在上面的目录中运行。',
        'state.searching': '正在搜索…',
        'state.gitLoading': '正在读取仓库状态…',
        'state.commandRunning': '正在运行…',
        'error.git': '无法读取仓库状态。',
        'error.command': '无法运行命令。',
        'error.createFile': '无法创建文件。',
      },
      'zh-TW': {
        'action.wrap': '自動換行',
        'action.exportCsv': '匯出 CSV',
        'action.exportJson': '匯出 JSON',
        'label.dropTitle': '放開即可上傳',
        'label.dropHint': '檔案會寫入下方顯示的目錄。',
        'label.uploadingProgress': '正在上傳 {done}/{total}…',
        'label.uploadSkipped': '{count} 個檔案已存在。',
        'label.uploadRenamed': '{count} 個檔案以其他名稱儲存。',
        'label.detectedType': '類型',
        'summary.files': '檔案',
        'summary.folders': '資料夾',
        'summary.totalSize': '總大小',
        'summary.types': '占用最多的檔案類型',
        'summary.noExtension': '無副檔名',
        'panel': '檔案',
        'page.title': '檔案',
        'page.intro': '瀏覽執行本 Harness 的機器上的檔案系統。',
        'action.home': '主目錄',
        'action.up': '上一層',
        'action.refresh': '重新整理',
        'action.go': '開啟',
        'action.newFolder': '新增資料夾',
        'action.create': '建立',
        'action.cancel': '取消',
        'action.download': '下載',
        'action.upload': '上傳',
        'label.path': '路徑',
        'label.name': '名稱',
        'label.kind': '類型',
        'label.size': '大小',
        'label.modified': '修改時間',
        'label.folderName': '資料夾名稱',
        'label.preview': '預覽',
        'label.noPreview': '選擇一個檔案以預覽其內容。',
        'label.binary': '該檔案不是文字，無法預覽。',
        'label.truncated': '僅顯示了該檔案的前一部分內容。',
        'label.imageFailed': '無法顯示該圖片。',
        'label.imageUnserved': '該檔案是一張圖片，但瀏覽器按檔名提供它，因此無法在此顯示。',
        'label.tooLarge': '該檔案超過單次下載的大小上限。',
        'label.uploadHint': '上傳的檔案會寫入下方顯示的目錄。',
        'label.uploadTooLarge': '該檔案超過單次上傳的大小上限。',
        'label.uploaded': '已上傳 {count} 個檔案。',
        'state.loading': '正在讀取目錄…',
        'state.empty': '該目錄為空。',
        'state.truncated': '該目錄的項目多於已列出的數量。',
        'state.uploading': '正在上傳…',
        'error.title': '無法讀取該目錄。',
        'error.create': '無法建立該目錄。',
        'error.upload': '無法上傳該檔案。',
        'action.newFile': '新建檔案',
        'action.search': '搜尋',
        'action.sourceControl': '原始碼管理',
        'action.terminal': '終端機',
        'tab.list': '目錄列表',
        'action.rename': '重新命名',
        'action.properties': '屬性',
        'action.delete': '刪除',
        'action.openTerminalHere': '終端機開啟本目錄',
        'action.copyRelative': '複製相對路徑',
        'action.copyAbsolute': '複製絕對路徑',
        'label.propertiesTitle': '屬性',
        'label.relativePath': '相對路徑',
        'label.absolutePath': '絕對路徑',
        'label.copied': '已複製到剪貼簿。',
        'label.copyFailed': '無法複製文字。',
        'label.renameHint': '輸入「{name}」的新名稱。',
        'label.deleteTitle': '刪除「{name}」？',
        'label.deleteHint': '此操作無法復原。',
        'label.kindFile': '檔案',
        'label.kindFolder': '資料夾',
        'action.close': '關閉',
        'label.newName': '名稱',
        'label.searchQuery': '檔案名稱',
        'label.searchResults': '搜尋結果（{count}）',
        'label.searchEmpty': '沒有符合的檔案。',
        'label.searchBack': '返回目錄',
        'label.gitBranch': '分支',
        'label.gitRepository': '儲存庫',
        'label.gitChanges': '變更',
        'label.gitClean': '工作區沒有變更。',
        'label.command': '命令',
        'label.commandHint': '在上面的目錄中執行。',
        'state.searching': '正在搜尋…',
        'state.gitLoading': '正在讀取儲存庫狀態…',
        'state.commandRunning': '正在執行…',
        'error.git': '無法讀取儲存庫狀態。',
        'error.command': '無法執行命令。',
        'error.createFile': '無法建立檔案。',
      },
      ja: {
        'action.wrap': '折り返し',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': '離してアップロード',
        'label.dropHint': 'ファイルは下に表示されているディレクトリに配置されます。',
        'label.uploadingProgress': 'アップロード中 {done}/{total}…',
        'label.uploadSkipped': '{count} 件のファイルはすでに存在しています。',
        'label.uploadRenamed': '{count} 件のファイルは別の名前で保存されました。',
        'label.detectedType': '種類',
        'summary.files': 'ファイル',
        'summary.folders': 'フォルダ',
        'summary.totalSize': '合計サイズ',
        'summary.types': 'サイズの大きいファイル種別',
        'summary.noExtension': '拡張子なし',
        'panel': 'ファイル',
        'page.title': 'ファイル',
        'page.intro': 'この Harness が動作しているマシンのファイルシステムを閲覧します。',
        'action.home': 'ホーム',
        'action.up': '上へ',
        'action.refresh': '更新',
        'action.go': '開く',
        'action.newFolder': '新しいフォルダ',
        'action.create': '作成',
        'action.cancel': 'キャンセル',
        'action.download': 'ダウンロード',
        'action.upload': 'アップロード',
        'label.path': 'パス',
        'label.name': '名前',
        'label.kind': '種類',
        'label.size': 'サイズ',
        'label.modified': '更新日時',
        'label.folderName': 'フォルダ名',
        'label.preview': 'プレビュー',
        'label.noPreview': 'ファイルを選ぶと内容をプレビューします。',
        'label.binary': 'このファイルはテキストではないためプレビューできません。',
        'label.truncated': 'ファイルの先頭部分のみ表示しています。',
        'label.imageFailed': 'この画像は表示できませんでした。',
        'label.imageUnserved': 'このファイルは画像ですが、ブラウザは名前で配信するため、ここでは表示できません。',
        'label.tooLarge': 'このファイルは 1 回のダウンロードの上限を超えています。',
        'label.uploadHint': 'アップロードしたファイルは下に表示されているディレクトリに書き込まれます。',
        'label.uploadTooLarge': 'このファイルは 1 回のアップロードの上限を超えています。',
        'label.uploaded': '{count} 件のファイルをアップロードしました。',
        'state.loading': 'ディレクトリを読み込んでいます…',
        'state.empty': 'このディレクトリは空です。',
        'state.truncated': 'このディレクトリには表示された数より多くの項目があります。',
        'state.uploading': 'アップロードしています…',
        'error.title': 'ディレクトリを読み込めませんでした。',
        'error.create': 'ディレクトリを作成できませんでした。',
        'error.upload': 'ファイルをアップロードできませんでした。',
        'action.newFile': '新しいファイル',
        'action.search': '検索',
        'action.sourceControl': 'ソース管理',
        'action.terminal': 'ターミナル',
        'tab.list': 'ディレクトリ一覧',
        'action.rename': '名前を変更',
        'action.properties': 'プロパティ',
        'action.delete': '削除',
        'action.openTerminalHere': 'このフォルダでターミナルを開く',
        'action.copyRelative': '相対パスをコピー',
        'action.copyAbsolute': '絶対パスをコピー',
        'label.propertiesTitle': 'プロパティ',
        'label.relativePath': '相対パス',
        'label.absolutePath': '絶対パス',
        'label.copied': 'クリップボードにコピーしました。',
        'label.copyFailed': 'テキストをコピーできませんでした。',
        'label.renameHint': '「{name}」の新しい名前を入力してください。',
        'label.deleteTitle': '「{name}」を削除しますか？',
        'label.deleteHint': 'この操作は取り消せません。',
        'label.kindFile': 'ファイル',
        'label.kindFolder': 'フォルダ',
        'action.close': '閉じる',
        'label.newName': '名前',
        'label.searchQuery': 'ファイル名',
        'label.searchResults': '検索結果（{count}）',
        'label.searchEmpty': '一致するファイルはありません。',
        'label.searchBack': 'フォルダに戻る',
        'label.gitBranch': 'ブランチ',
        'label.gitRepository': 'リポジトリ',
        'label.gitChanges': '変更',
        'label.gitClean': '作業ツリーに変更はありません。',
        'label.command': 'コマンド',
        'label.commandHint': '上のフォルダで実行されます。',
        'state.searching': '検索中…',
        'state.gitLoading': 'リポジトリの状態を読み込み中…',
        'state.commandRunning': '実行中…',
        'error.git': 'リポジトリの状態を読み取れませんでした。',
        'error.command': 'コマンドを実行できませんでした。',
        'error.createFile': 'ファイルを作成できませんでした。',
      },
      ko: {
        'action.wrap': '줄 바꿈',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': '놓으면 업로드됩니다',
        'label.dropHint': '파일은 아래에 표시된 디렉터리에 놓입니다.',
        'label.uploadingProgress': '업로드 중 {done}/{total}…',
        'label.uploadSkipped': '{count}개의 파일이 이미 있습니다.',
        'label.uploadRenamed': '{count}개의 파일이 다른 이름으로 저장되었습니다.',
        'label.detectedType': '유형',
        'summary.files': '파일',
        'summary.folders': '폴더',
        'summary.totalSize': '전체 크기',
        'summary.types': '가장 큰 파일 형식',
        'summary.noExtension': '확장자 없음',
        'panel': '파일',
        'page.title': '파일',
        'page.intro': '이 Harness가 실행 중인 컴퓨터의 파일 시스템을 살펴봅니다.',
        'action.home': '홈',
        'action.up': '상위 폴더',
        'action.refresh': '새로 고침',
        'action.go': '열기',
        'action.newFolder': '새 폴더',
        'action.create': '만들기',
        'action.cancel': '취소',
        'action.download': '다운로드',
        'action.upload': '업로드',
        'label.path': '경로',
        'label.name': '이름',
        'label.kind': '유형',
        'label.size': '크기',
        'label.modified': '수정 시간',
        'label.folderName': '폴더 이름',
        'label.preview': '미리 보기',
        'label.noPreview': '파일을 선택하면 내용을 미리 봅니다.',
        'label.binary': '텍스트가 아닌 파일이라 미리 볼 수 없습니다.',
        'label.truncated': '파일의 앞부분만 표시합니다.',
        'label.imageFailed': '이 이미지를 표시할 수 없습니다.',
        'label.imageUnserved': '이 파일은 이미지이지만 브라우저가 이름으로 제공하므로 여기에서 표시할 수 없습니다.',
        'label.tooLarge': '이 파일은 한 번의 다운로드 한도를 넘습니다.',
        'label.uploadHint': '업로드한 파일은 아래에 표시된 디렉터리에 기록됩니다.',
        'label.uploadTooLarge': '이 파일은 한 번의 업로드 한도를 넘습니다.',
        'label.uploaded': '파일 {count}개를 업로드했습니다.',
        'state.loading': '디렉터리를 읽는 중…',
        'state.empty': '이 디렉터리는 비어 있습니다.',
        'state.truncated': '이 디렉터리에는 표시된 것보다 많은 항목이 있습니다.',
        'state.uploading': '업로드하는 중…',
        'error.title': '디렉터리를 읽을 수 없습니다.',
        'error.create': '디렉터리를 만들 수 없습니다.',
        'error.upload': '파일을 업로드할 수 없습니다.',
        'action.newFile': '새 파일',
        'action.search': '검색',
        'action.sourceControl': '소스 관리',
        'action.terminal': '터미널',
        'tab.list': '디렉터리 목록',
        'action.rename': '이름 바꾸기',
        'action.properties': '속성',
        'action.delete': '삭제',
        'action.openTerminalHere': '이 디렉터리에서 터미널 열기',
        'action.copyRelative': '상대 경로 복사',
        'action.copyAbsolute': '절대 경로 복사',
        'label.propertiesTitle': '속성',
        'label.relativePath': '상대 경로',
        'label.absolutePath': '절대 경로',
        'label.copied': '클립보드에 복사했습니다.',
        'label.copyFailed': '텍스트를 복사할 수 없습니다.',
        'label.renameHint': '“{name}”의 새 이름을 입력하세요.',
        'label.deleteTitle': '“{name}”을(를) 삭제할까요?',
        'label.deleteHint': '이 작업은 되돌릴 수 없습니다.',
        'label.kindFile': '파일',
        'label.kindFolder': '폴더',
        'action.close': '닫기',
        'label.newName': '이름',
        'label.searchQuery': '파일 이름',
        'label.searchResults': '검색 결과 ({count})',
        'label.searchEmpty': '일치하는 파일이 없습니다.',
        'label.searchBack': '폴더로 돌아가기',
        'label.gitBranch': '브랜치',
        'label.gitRepository': '저장소',
        'label.gitChanges': '변경',
        'label.gitClean': '작업 트리에 변경이 없습니다.',
        'label.command': '명령',
        'label.commandHint': '위 폴더에서 실행됩니다.',
        'state.searching': '검색 중…',
        'state.gitLoading': '저장소 상태를 읽는 중…',
        'state.commandRunning': '실행 중…',
        'error.git': '저장소 상태를 읽을 수 없습니다.',
        'error.command': '명령을 실행할 수 없습니다.',
        'error.createFile': '파일을 만들 수 없습니다.',
      },
      fr: {
        'action.wrap': 'Retour à la ligne',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Déposez pour téléverser',
        'label.dropHint': 'Les fichiers arrivent dans le dossier affiché ci-dessous.',
        'label.uploadingProgress': 'Téléversement {done}/{total}…',
        'label.uploadSkipped': '{count} fichier(s) étaient déjà là.',
        'label.uploadRenamed': '{count} fichier(s) ont été enregistrés sous un autre nom.',
        'label.detectedType': 'Type',
        'summary.files': 'Fichiers',
        'summary.folders': 'Dossiers',
        'summary.totalSize': 'Taille totale',
        'summary.types': 'Principaux types de fichiers',
        'summary.noExtension': 'sans extension',
        'panel': 'Fichiers',
        'page.title': 'Fichiers',
        'page.intro': 'Parcourir le système de fichiers de la machine qui exécute ce Harness.',
        'action.home': 'Dossier personnel',
        'action.up': 'Parent',
        'action.refresh': 'Actualiser',
        'action.go': 'Ouvrir',
        'action.newFolder': 'Nouveau dossier',
        'action.create': 'Créer',
        'action.cancel': 'Annuler',
        'action.download': 'Télécharger',
        'action.upload': 'Téléverser',
        'label.path': 'Chemin',
        'label.name': 'Nom',
        'label.kind': 'Type',
        'label.size': 'Taille',
        'label.modified': 'Modifié',
        'label.folderName': 'Nom du dossier',
        'label.preview': 'Aperçu',
        'label.noPreview': 'Sélectionnez un fichier pour en voir le contenu.',
        'label.binary': 'Ce fichier n’est pas du texte ; aucun aperçu n’est possible.',
        'label.truncated': 'Seule la première partie de ce fichier est affichée.',
        'label.imageFailed': 'Cette image n’a pas pu être affichée.',
        'label.imageUnserved': 'Ce fichier est une image, mais le navigateur la sert selon son nom ; elle ne peut pas être affichée ici.',
        'label.tooLarge': 'Ce fichier dépasse la limite d’un téléchargement.',
        'label.uploadHint': 'Les fichiers téléversés sont écrits dans le dossier affiché ci-dessous.',
        'label.uploadTooLarge': 'Ce fichier dépasse la limite d’un téléversement.',
        'label.uploaded': '{count} fichier(s) téléversé(s).',
        'state.loading': 'Lecture du dossier…',
        'state.empty': 'Ce dossier est vide.',
        'state.truncated': 'Ce dossier contient plus d’éléments que ceux listés.',
        'state.uploading': 'Téléversement…',
        'error.title': 'Le dossier n’a pas pu être lu.',
        'error.create': 'Le dossier n’a pas pu être créé.',
        'error.upload': 'Le fichier n’a pas pu être téléversé.',
        'action.newFile': 'Nouveau fichier',
        'action.search': 'Rechercher',
        'action.sourceControl': 'Contrôle de version',
        'action.terminal': 'Terminal',
        'tab.list': 'Liste des fichiers',
        'action.rename': 'Renommer',
        'action.properties': 'Propriétés',
        'action.delete': 'Supprimer',
        'action.openTerminalHere': 'Ouvrir un terminal ici',
        'action.copyRelative': 'Copier le chemin relatif',
        'action.copyAbsolute': 'Copier le chemin absolu',
        'label.propertiesTitle': 'Propriétés',
        'label.relativePath': 'Chemin relatif',
        'label.absolutePath': 'Chemin absolu',
        'label.copied': 'Copié dans le presse-papiers.',
        'label.copyFailed': 'Le texte n’a pas pu être copié.',
        'label.renameHint': 'Saisissez le nouveau nom de « {name} ».',
        'label.deleteTitle': 'Supprimer « {name} » ?',
        'label.deleteHint': 'Cette action est irréversible.',
        'label.kindFile': 'Fichier',
        'label.kindFolder': 'Dossier',
        'action.close': 'Fermer',
        'label.newName': 'Nom',
        'label.searchQuery': 'Nom du fichier',
        'label.searchResults': 'Résultats de la recherche ({count})',
        'label.searchEmpty': 'Aucun fichier ne correspond.',
        'label.searchBack': 'Retour au dossier',
        'label.gitBranch': 'Branche',
        'label.gitRepository': 'Dépôt',
        'label.gitChanges': 'Modifications',
        'label.gitClean': 'L’arbre de travail ne présente aucune modification.',
        'label.command': 'Commande',
        'label.commandHint': 'Exécutée dans le dossier ci-dessus.',
        'state.searching': 'Recherche…',
        'state.gitLoading': 'Lecture de l’état du dépôt…',
        'state.commandRunning': 'En cours…',
        'error.git': 'L’état du dépôt n’a pas pu être lu.',
        'error.command': 'La commande n’a pas pu être exécutée.',
        'error.createFile': 'Le fichier n’a pas pu être créé.',
      },
      de: {
        'action.wrap': 'Zeilenumbruch',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Zum Hochladen loslassen',
        'label.dropHint': 'Die Dateien landen im unten angezeigten Ordner.',
        'label.uploadingProgress': 'Wird hochgeladen {done}/{total}…',
        'label.uploadSkipped': '{count} Datei(en) waren bereits vorhanden.',
        'label.uploadRenamed': '{count} Datei(en) wurden unter anderem Namen gespeichert.',
        'label.detectedType': 'Art',
        'summary.files': 'Dateien',
        'summary.folders': 'Ordner',
        'summary.totalSize': 'Gesamtgröße',
        'summary.types': 'Größte Dateitypen',
        'summary.noExtension': 'ohne Endung',
        'panel': 'Dateien',
        'page.title': 'Dateien',
        'page.intro': 'Das Dateisystem des Rechners durchsuchen, auf dem dieses Harness läuft.',
        'action.home': 'Persönlicher Ordner',
        'action.up': 'Übergeordnet',
        'action.refresh': 'Aktualisieren',
        'action.go': 'Öffnen',
        'action.newFolder': 'Neuer Ordner',
        'action.create': 'Anlegen',
        'action.cancel': 'Abbrechen',
        'action.download': 'Herunterladen',
        'action.upload': 'Hochladen',
        'label.path': 'Pfad',
        'label.name': 'Name',
        'label.kind': 'Art',
        'label.size': 'Größe',
        'label.modified': 'Geändert',
        'label.folderName': 'Ordnername',
        'label.preview': 'Vorschau',
        'label.noPreview': 'Wählen Sie eine Datei, um ihren Inhalt zu sehen.',
        'label.binary': 'Diese Datei ist kein Text; eine Vorschau ist nicht möglich.',
        'label.truncated': 'Nur der erste Teil dieser Datei wird angezeigt.',
        'label.imageFailed': 'Dieses Bild konnte nicht angezeigt werden.',
        'label.imageUnserved': 'Diese Datei ist ein Bild, aber der Browser liefert sie nach ihrem Namen; hier kann sie nicht angezeigt werden.',
        'label.tooLarge': 'Diese Datei ist größer als ein Download tragen darf.',
        'label.uploadHint': 'Hochgeladene Dateien werden in den unten angezeigten Ordner geschrieben.',
        'label.uploadTooLarge': 'Diese Datei ist größer als ein Upload tragen darf.',
        'label.uploaded': '{count} Datei(en) hochgeladen.',
        'state.loading': 'Ordner wird gelesen…',
        'state.empty': 'Dieser Ordner ist leer.',
        'state.truncated': 'Dieser Ordner enthält mehr Einträge als aufgelistet sind.',
        'state.uploading': 'Wird hochgeladen…',
        'error.title': 'Der Ordner konnte nicht gelesen werden.',
        'error.create': 'Der Ordner konnte nicht angelegt werden.',
        'error.upload': 'Die Datei konnte nicht hochgeladen werden.',
        'action.newFile': 'Neue Datei',
        'action.search': 'Suchen',
        'action.sourceControl': 'Versionsverwaltung',
        'action.terminal': 'Terminal',
        'tab.list': 'Dateiliste',
        'action.rename': 'Umbenennen',
        'action.properties': 'Eigenschaften',
        'action.delete': 'Löschen',
        'action.openTerminalHere': 'Terminal hier öffnen',
        'action.copyRelative': 'Relativen Pfad kopieren',
        'action.copyAbsolute': 'Absoluten Pfad kopieren',
        'label.propertiesTitle': 'Eigenschaften',
        'label.relativePath': 'Relativer Pfad',
        'label.absolutePath': 'Absoluter Pfad',
        'label.copied': 'In die Zwischenablage kopiert.',
        'label.copyFailed': 'Der Text konnte nicht kopiert werden.',
        'label.renameHint': 'Geben Sie den neuen Namen für „{name}“ ein.',
        'label.deleteTitle': '„{name}“ löschen?',
        'label.deleteHint': 'Dies kann nicht rückgängig gemacht werden.',
        'label.kindFile': 'Datei',
        'label.kindFolder': 'Ordner',
        'action.close': 'Schließen',
        'label.newName': 'Name',
        'label.searchQuery': 'Dateiname',
        'label.searchResults': 'Suchergebnisse ({count})',
        'label.searchEmpty': 'Keine Datei passt.',
        'label.searchBack': 'Zurück zum Ordner',
        'label.gitBranch': 'Branch',
        'label.gitRepository': 'Repository',
        'label.gitChanges': 'Änderungen',
        'label.gitClean': 'Der Arbeitsbaum hat keine Änderung.',
        'label.command': 'Befehl',
        'label.commandHint': 'Wird im oben gezeigten Ordner ausgeführt.',
        'state.searching': 'Suche läuft…',
        'state.gitLoading': 'Repository-Status wird gelesen…',
        'state.commandRunning': 'Läuft…',
        'error.git': 'Der Repository-Status konnte nicht gelesen werden.',
        'error.command': 'Der Befehl konnte nicht ausgeführt werden.',
        'error.createFile': 'Die Datei konnte nicht erstellt werden.',
      },
      es: {
        'action.wrap': 'Ajuste de línea',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Suelta para subir',
        'label.dropHint': 'Los archivos llegan a la carpeta que se muestra abajo.',
        'label.uploadingProgress': 'Subiendo {done}/{total}…',
        'label.uploadSkipped': '{count} archivo(s) ya estaban ahí.',
        'label.uploadRenamed': '{count} archivo(s) se guardaron con otro nombre.',
        'label.detectedType': 'Tipo',
        'summary.files': 'Archivos',
        'summary.folders': 'Carpetas',
        'summary.totalSize': 'Tamaño total',
        'summary.types': 'Tipos de archivo más grandes',
        'summary.noExtension': 'sin extensión',
        'panel': 'Archivos',
        'page.title': 'Archivos',
        'page.intro': 'Explora el sistema de archivos de la máquina que ejecuta este Harness.',
        'action.home': 'Inicio',
        'action.up': 'Subir',
        'action.refresh': 'Actualizar',
        'action.go': 'Abrir',
        'action.newFolder': 'Nueva carpeta',
        'action.create': 'Crear',
        'action.cancel': 'Cancelar',
        'action.download': 'Descargar',
        'action.upload': 'Subir',
        'label.path': 'Ruta',
        'label.name': 'Nombre',
        'label.kind': 'Tipo',
        'label.size': 'Tamaño',
        'label.modified': 'Modificado',
        'label.folderName': 'Nombre de la carpeta',
        'label.preview': 'Vista previa',
        'label.noPreview': 'Selecciona un archivo para ver su contenido.',
        'label.binary': 'Este archivo no es texto; no hay vista previa.',
        'label.truncated': 'Solo se muestra la primera parte de este archivo.',
        'label.imageFailed': 'No se pudo mostrar esta imagen.',
        'label.imageUnserved': 'Este archivo es una imagen, pero el navegador lo sirve por su nombre, así que no puede mostrarse aquí.',
        'label.tooLarge': 'Este archivo supera el límite de una descarga.',
        'label.uploadHint': 'Los archivos subidos se escriben en el directorio que se muestra abajo.',
        'label.uploadTooLarge': 'Este archivo supera el límite de una subida.',
        'label.uploaded': 'Se subieron {count} archivo(s).',
        'state.loading': 'Leyendo el directorio…',
        'state.empty': 'Este directorio está vacío.',
        'state.truncated': 'Este directorio tiene más entradas de las que se muestran.',
        'state.uploading': 'Subiendo…',
        'error.title': 'No se pudo leer el directorio.',
        'error.create': 'No se pudo crear el directorio.',
        'error.upload': 'No se pudo subir el archivo.',
        'action.newFile': 'Nuevo archivo',
        'action.search': 'Buscar',
        'action.sourceControl': 'Control de versiones',
        'action.terminal': 'Terminal',
        'tab.list': 'Lista de archivos',
        'action.rename': 'Renombrar',
        'action.properties': 'Propiedades',
        'action.delete': 'Eliminar',
        'action.openTerminalHere': 'Abrir terminal aquí',
        'action.copyRelative': 'Copiar ruta relativa',
        'action.copyAbsolute': 'Copiar ruta absoluta',
        'label.propertiesTitle': 'Propiedades',
        'label.relativePath': 'Ruta relativa',
        'label.absolutePath': 'Ruta absoluta',
        'label.copied': 'Copiado al portapapeles.',
        'label.copyFailed': 'No se pudo copiar el texto.',
        'label.renameHint': 'Introduce el nuevo nombre de «{name}».',
        'label.deleteTitle': '¿Eliminar «{name}»?',
        'label.deleteHint': 'Esta acción no se puede deshacer.',
        'label.kindFile': 'Archivo',
        'label.kindFolder': 'Carpeta',
        'action.close': 'Cerrar',
        'label.newName': 'Nombre',
        'label.searchQuery': 'Nombre de archivo',
        'label.searchResults': 'Resultados de la búsqueda ({count})',
        'label.searchEmpty': 'Ningún archivo coincide.',
        'label.searchBack': 'Volver a la carpeta',
        'label.gitBranch': 'Rama',
        'label.gitRepository': 'Repositorio',
        'label.gitChanges': 'Cambios',
        'label.gitClean': 'El árbol de trabajo no tiene cambios.',
        'label.command': 'Comando',
        'label.commandHint': 'Se ejecuta en la carpeta de arriba.',
        'state.searching': 'Buscando…',
        'state.gitLoading': 'Leyendo el estado del repositorio…',
        'state.commandRunning': 'Ejecutando…',
        'error.git': 'No se pudo leer el estado del repositorio.',
        'error.command': 'No se pudo ejecutar el comando.',
        'error.createFile': 'No se pudo crear el archivo.',
      },
      ru: {
        'action.wrap': 'Перенос строк',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Отпустите, чтобы загрузить',
        'label.dropHint': 'Файлы попадут в папку, показанную ниже.',
        'label.uploadingProgress': 'Загрузка {done}/{total}…',
        'label.uploadSkipped': '{count} файл(ов) уже были здесь.',
        'label.uploadRenamed': '{count} файл(ов) сохранены под другим именем.',
        'label.detectedType': 'Тип',
        'summary.files': 'Файлы',
        'summary.folders': 'Папки',
        'summary.totalSize': 'Общий размер',
        'summary.types': 'Крупнейшие типы файлов',
        'summary.noExtension': 'без расширения',
        'panel': 'Файлы',
        'page.title': 'Файлы',
        'page.intro': 'Просмотр файловой системы машины, на которой работает этот Harness.',
        'action.home': 'Домашний каталог',
        'action.up': 'Вверх',
        'action.refresh': 'Обновить',
        'action.go': 'Открыть',
        'action.newFolder': 'Новая папка',
        'action.create': 'Создать',
        'action.cancel': 'Отмена',
        'action.download': 'Скачать',
        'action.upload': 'Загрузить',
        'label.path': 'Путь',
        'label.name': 'Имя',
        'label.kind': 'Тип',
        'label.size': 'Размер',
        'label.modified': 'Изменён',
        'label.folderName': 'Имя папки',
        'label.preview': 'Просмотр',
        'label.noPreview': 'Выберите файл, чтобы посмотреть его содержимое.',
        'label.binary': 'Это не текстовый файл, просмотр недоступен.',
        'label.truncated': 'Показана только первая часть файла.',
        'label.imageFailed': 'Не удалось показать это изображение.',
        'label.imageUnserved': 'Это изображение, но браузер отдаёт его по имени, поэтому здесь его показать нельзя.',
        'label.tooLarge': 'Этот файл больше, чем может нести одна загрузка.',
        'label.uploadHint': 'Загруженные файлы записываются в каталог, показанный ниже.',
        'label.uploadTooLarge': 'Этот файл больше, чем может нести одна отправка.',
        'label.uploaded': 'Загружено файлов: {count}.',
        'state.loading': 'Чтение каталога…',
        'state.empty': 'Каталог пуст.',
        'state.truncated': 'В каталоге больше элементов, чем показано.',
        'state.uploading': 'Загрузка…',
        'error.title': 'Не удалось прочитать каталог.',
        'error.create': 'Не удалось создать каталог.',
        'error.upload': 'Не удалось загрузить файл.',
        'action.newFile': 'Новый файл',
        'action.search': 'Поиск',
        'action.sourceControl': 'Контроль версий',
        'action.terminal': 'Терминал',
        'tab.list': 'Список файлов',
        'action.rename': 'Переименовать',
        'action.properties': 'Свойства',
        'action.delete': 'Удалить',
        'action.openTerminalHere': 'Открыть терминал здесь',
        'action.copyRelative': 'Копировать относительный путь',
        'action.copyAbsolute': 'Копировать абсолютный путь',
        'label.propertiesTitle': 'Свойства',
        'label.relativePath': 'Относительный путь',
        'label.absolutePath': 'Абсолютный путь',
        'label.copied': 'Скопировано в буфер обмена.',
        'label.copyFailed': 'Не удалось скопировать текст.',
        'label.renameHint': 'Введите новое имя для «{name}».',
        'label.deleteTitle': 'Удалить «{name}»?',
        'label.deleteHint': 'Это действие нельзя отменить.',
        'label.kindFile': 'Файл',
        'label.kindFolder': 'Папка',
        'action.close': 'Закрыть',
        'label.newName': 'Имя',
        'label.searchQuery': 'Имя файла',
        'label.searchResults': 'Результаты поиска ({count})',
        'label.searchEmpty': 'Нет подходящих файлов.',
        'label.searchBack': 'Назад к папке',
        'label.gitBranch': 'Ветка',
        'label.gitRepository': 'Репозиторий',
        'label.gitChanges': 'Изменения',
        'label.gitClean': 'В рабочем дереве нет изменений.',
        'label.command': 'Команда',
        'label.commandHint': 'Выполняется в папке, показанной выше.',
        'state.searching': 'Поиск…',
        'state.gitLoading': 'Чтение состояния репозитория…',
        'state.commandRunning': 'Выполняется…',
        'error.git': 'Не удалось прочитать состояние репозитория.',
        'error.command': 'Не удалось выполнить команду.',
        'error.createFile': 'Не удалось создать файл.',
      },
      'pt-BR': {
        'action.wrap': 'Quebra de linha',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Solte para enviar',
        'label.dropHint': 'Os arquivos chegam na pasta mostrada abaixo.',
        'label.uploadingProgress': 'Enviando {done}/{total}…',
        'label.uploadSkipped': '{count} arquivo(s) já estavam lá.',
        'label.uploadRenamed': '{count} arquivo(s) foram salvos com outro nome.',
        'label.detectedType': 'Tipo',
        'summary.files': 'Arquivos',
        'summary.folders': 'Pastas',
        'summary.totalSize': 'Tamanho total',
        'summary.types': 'Maiores tipos de arquivo',
        'summary.noExtension': 'sem extensão',
        'panel': 'Arquivos',
        'page.title': 'Arquivos',
        'page.intro': 'Explore o sistema de arquivos da máquina que executa este Harness.',
        'action.home': 'Início',
        'action.up': 'Acima',
        'action.refresh': 'Atualizar',
        'action.go': 'Abrir',
        'action.newFolder': 'Nova pasta',
        'action.create': 'Criar',
        'action.cancel': 'Cancelar',
        'action.download': 'Baixar',
        'action.upload': 'Enviar',
        'label.path': 'Caminho',
        'label.name': 'Nome',
        'label.kind': 'Tipo',
        'label.size': 'Tamanho',
        'label.modified': 'Modificado',
        'label.folderName': 'Nome da pasta',
        'label.preview': 'Pré-visualização',
        'label.noPreview': 'Selecione um arquivo para ver o conteúdo.',
        'label.binary': 'Este arquivo não é texto; não há pré-visualização.',
        'label.truncated': 'Apenas a primeira parte deste arquivo é exibida.',
        'label.imageFailed': 'Não foi possível exibir esta imagem.',
        'label.imageUnserved': 'Este arquivo é uma imagem, mas o navegador o serve pelo nome, então não pode ser mostrado aqui.',
        'label.tooLarge': 'Este arquivo é maior do que um download pode carregar.',
        'label.uploadHint': 'Os arquivos enviados são gravados no diretório mostrado abaixo.',
        'label.uploadTooLarge': 'Este arquivo é maior do que um envio pode carregar.',
        'label.uploaded': '{count} arquivo(s) enviado(s).',
        'state.loading': 'Lendo o diretório…',
        'state.empty': 'Este diretório está vazio.',
        'state.truncated': 'Este diretório tem mais entradas do que as listadas.',
        'state.uploading': 'Enviando…',
        'error.title': 'Não foi possível ler o diretório.',
        'error.create': 'Não foi possível criar o diretório.',
        'error.upload': 'Não foi possível enviar o arquivo.',
        'action.newFile': 'Novo arquivo',
        'action.search': 'Pesquisar',
        'action.sourceControl': 'Controle de versão',
        'action.terminal': 'Terminal',
        'tab.list': 'Lista de arquivos',
        'action.rename': 'Renomear',
        'action.properties': 'Propriedades',
        'action.delete': 'Excluir',
        'action.openTerminalHere': 'Abrir terminal aqui',
        'action.copyRelative': 'Copiar caminho relativo',
        'action.copyAbsolute': 'Copiar caminho absoluto',
        'label.propertiesTitle': 'Propriedades',
        'label.relativePath': 'Caminho relativo',
        'label.absolutePath': 'Caminho absoluto',
        'label.copied': 'Copiado para a área de transferência.',
        'label.copyFailed': 'Não foi possível copiar o texto.',
        'label.renameHint': 'Digite o novo nome de “{name}”.',
        'label.deleteTitle': 'Excluir “{name}”?',
        'label.deleteHint': 'Isto não pode ser desfeito.',
        'label.kindFile': 'Arquivo',
        'label.kindFolder': 'Pasta',
        'action.close': 'Fechar',
        'label.newName': 'Nome',
        'label.searchQuery': 'Nome do arquivo',
        'label.searchResults': 'Resultados da busca ({count})',
        'label.searchEmpty': 'Nenhum arquivo corresponde.',
        'label.searchBack': 'Voltar à pasta',
        'label.gitBranch': 'Ramo',
        'label.gitRepository': 'Repositório',
        'label.gitChanges': 'Alterações',
        'label.gitClean': 'A árvore de trabalho não tem alterações.',
        'label.command': 'Comando',
        'label.commandHint': 'Executa na pasta acima.',
        'state.searching': 'Buscando…',
        'state.gitLoading': 'Lendo o estado do repositório…',
        'state.commandRunning': 'Executando…',
        'error.git': 'Não foi possível ler o estado do repositório.',
        'error.command': 'Não foi possível executar o comando.',
        'error.createFile': 'Não foi possível criar o arquivo.',
      },
      it: {
        'action.wrap': 'Manda a capo',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Rilascia per caricare',
        'label.dropHint': 'I file arrivano nella cartella mostrata sotto.',
        'label.uploadingProgress': 'Caricamento {done}/{total}…',
        'label.uploadSkipped': '{count} file erano già presenti.',
        'label.uploadRenamed': '{count} file sono stati salvati con un altro nome.',
        'label.detectedType': 'Tipo',
        'summary.files': 'File',
        'summary.folders': 'Cartelle',
        'summary.totalSize': 'Dimensione totale',
        'summary.types': 'Tipi di file più grandi',
        'summary.noExtension': 'senza estensione',
        'panel': 'File',
        'page.title': 'File',
        'page.intro': 'Sfoglia il file system della macchina che esegue questo Harness.',
        'action.home': 'Cartella home',
        'action.up': 'Superiore',
        'action.refresh': 'Aggiorna',
        'action.go': 'Apri',
        'action.newFolder': 'Nuova cartella',
        'action.create': 'Crea',
        'action.cancel': 'Annulla',
        'action.download': 'Scarica',
        'action.upload': 'Carica',
        'label.path': 'Percorso',
        'label.name': 'Nome',
        'label.kind': 'Tipo',
        'label.size': 'Dimensione',
        'label.modified': 'Modificato',
        'label.folderName': 'Nome della cartella',
        'label.preview': 'Anteprima',
        'label.noPreview': 'Seleziona un file per vederne il contenuto.',
        'label.binary': 'Questo file non è di testo; non c’è anteprima.',
        'label.truncated': 'È mostrata solo la prima parte di questo file.',
        'label.imageFailed': 'Non è stato possibile mostrare questa immagine.',
        'label.imageUnserved': 'Questo file è un’immagine, ma il browser lo serve in base al nome, quindi non può essere mostrato qui.',
        'label.tooLarge': 'Questo file supera il limite di un download.',
        'label.uploadHint': 'I file caricati vengono scritti nella cartella mostrata sotto.',
        'label.uploadTooLarge': 'Questo file supera il limite di un caricamento.',
        'label.uploaded': 'Caricati {count} file.',
        'state.loading': 'Lettura della cartella…',
        'state.empty': 'Questa cartella è vuota.',
        'state.truncated': 'Questa cartella contiene più voci di quante ne siano elencate.',
        'state.uploading': 'Caricamento…',
        'error.title': 'Impossibile leggere la cartella.',
        'error.create': 'Impossibile creare la cartella.',
        'error.upload': 'Impossibile caricare il file.',
        'action.newFile': 'Nuovo file',
        'action.search': 'Cerca',
        'action.sourceControl': 'Controllo versione',
        'action.terminal': 'Terminal',
        'tab.list': 'Elenco file',
        'action.rename': 'Rinomina',
        'action.properties': 'Proprietà',
        'action.delete': 'Elimina',
        'action.openTerminalHere': 'Apri terminale qui',
        'action.copyRelative': 'Copia percorso relativo',
        'action.copyAbsolute': 'Copia percorso assoluto',
        'label.propertiesTitle': 'Proprietà',
        'label.relativePath': 'Percorso relativo',
        'label.absolutePath': 'Percorso assoluto',
        'label.copied': 'Copiato negli appunti.',
        'label.copyFailed': 'Impossibile copiare il testo.',
        'label.renameHint': 'Inserisci il nuovo nome per «{name}».',
        'label.deleteTitle': 'Eliminare «{name}»?',
        'label.deleteHint': 'Questa operazione non può essere annullata.',
        'label.kindFile': 'File',
        'label.kindFolder': 'Cartella',
        'action.close': 'Chiudi',
        'label.newName': 'Nome',
        'label.searchQuery': 'Nome file',
        'label.searchResults': 'Risultati della ricerca ({count})',
        'label.searchEmpty': 'Nessun file corrisponde.',
        'label.searchBack': 'Torna alla cartella',
        'label.gitBranch': 'Ramo',
        'label.gitRepository': 'Repository',
        'label.gitChanges': 'Modifiche',
        'label.gitClean': 'L’albero di lavoro non ha modifiche.',
        'label.command': 'Comando',
        'label.commandHint': 'Viene eseguito nella cartella qui sopra.',
        'state.searching': 'Ricerca in corso…',
        'state.gitLoading': 'Lettura dello stato del repository…',
        'state.commandRunning': 'In esecuzione…',
        'error.git': 'Non è stato possibile leggere lo stato del repository.',
        'error.command': 'Non è stato possibile eseguire il comando.',
        'error.createFile': 'Non è stato possibile creare il file.',
      },
      tr: {
        'action.wrap': 'Satır kaydırma',
        'action.exportCsv': 'CSV',
        'action.exportJson': 'JSON',
        'label.dropTitle': 'Yüklemek için bırakın',
        'label.dropHint': 'Dosyalar aşağıda gösterilen dizine gelir.',
        'label.uploadingProgress': 'Yükleniyor {done}/{total}…',
        'label.uploadSkipped': '{count} dosya zaten oradaydı.',
        'label.uploadRenamed': '{count} dosya başka bir adla kaydedildi.',
        'label.detectedType': 'Tür',
        'summary.files': 'Dosyalar',
        'summary.folders': 'Klasörler',
        'summary.totalSize': 'Toplam boyut',
        'summary.types': 'En büyük dosya türleri',
        'summary.noExtension': 'uzantısız',
        'panel': 'Dosyalar',
        'page.title': 'Dosyalar',
        'page.intro': 'Bu Harness’in çalıştığı makinenin dosya sistemine göz atın.',
        'action.home': 'Ev dizini',
        'action.up': 'Üst dizin',
        'action.refresh': 'Yenile',
        'action.go': 'Aç',
        'action.newFolder': 'Yeni klasör',
        'action.create': 'Oluştur',
        'action.cancel': 'Vazgeç',
        'action.download': 'İndir',
        'action.upload': 'Yükle',
        'label.path': 'Yol',
        'label.name': 'Ad',
        'label.kind': 'Tür',
        'label.size': 'Boyut',
        'label.modified': 'Değiştirilme',
        'label.folderName': 'Klasör adı',
        'label.preview': 'Önizleme',
        'label.noPreview': 'İçeriğini görmek için bir dosya seçin.',
        'label.binary': 'Bu dosya metin değil; önizleme yok.',
        'label.truncated': 'Yalnızca bu dosyanın ilk bölümü gösteriliyor.',
        'label.imageFailed': 'Bu görsel gösterilemedi.',
        'label.imageUnserved': 'Bu dosya bir görsel, ancak tarayıcı onu adına göre sunduğu için burada gösterilemez.',
        'label.tooLarge': 'Bu dosya tek bir indirmenin taşıyabileceğinden büyük.',
        'label.uploadHint': 'Yüklenen dosyalar aşağıda gösterilen dizine yazılır.',
        'label.uploadTooLarge': 'Bu dosya tek bir yüklemenin taşıyabileceğinden büyük.',
        'label.uploaded': '{count} dosya yüklendi.',
        'state.loading': 'Dizin okunuyor…',
        'state.empty': 'Bu dizin boş.',
        'state.truncated': 'Bu dizinde listelenenden daha fazla öğe var.',
        'state.uploading': 'Yükleniyor…',
        'error.title': 'Dizin okunamadı.',
        'error.create': 'Dizin oluşturulamadı.',
        'error.upload': 'Dosya yüklenemedi.',
        'action.newFile': 'Yeni dosya',
        'action.search': 'Ara',
        'action.sourceControl': 'Kaynak denetimi',
        'action.terminal': 'Terminal',
        'tab.list': 'Dizin listesi',
        'action.rename': 'Yeniden adlandır',
        'action.properties': 'Özellikler',
        'action.delete': 'Sil',
        'action.openTerminalHere': 'Terminali burada aç',
        'action.copyRelative': 'Göreli yolu kopyala',
        'action.copyAbsolute': 'Mutlak yolu kopyala',
        'label.propertiesTitle': 'Özellikler',
        'label.relativePath': 'Göreli yol',
        'label.absolutePath': 'Mutlak yol',
        'label.copied': 'Panoya kopyalandı.',
        'label.copyFailed': 'Metin kopyalanamadı.',
        'label.renameHint': '“{name}” için yeni adı girin.',
        'label.deleteTitle': '“{name}” silinsin mi?',
        'label.deleteHint': 'Bu işlem geri alınamaz.',
        'label.kindFile': 'Dosya',
        'label.kindFolder': 'Klasör',
        'action.close': 'Kapat',
        'label.newName': 'Ad',
        'label.searchQuery': 'Dosya adı',
        'label.searchResults': 'Arama sonuçları ({count})',
        'label.searchEmpty': 'Eşleşen dosya yok.',
        'label.searchBack': 'Klasöre dön',
        'label.gitBranch': 'Dal',
        'label.gitRepository': 'Depo',
        'label.gitChanges': 'Değişiklikler',
        'label.gitClean': 'Çalışma ağacında değişiklik yok.',
        'label.command': 'Komut',
        'label.commandHint': 'Yukarıdaki klasörde çalışır.',
        'state.searching': 'Aranıyor…',
        'state.gitLoading': 'Depo durumu okunuyor…',
        'state.commandRunning': 'Çalışıyor…',
        'error.git': 'Depo durumu okunamadı.',
        'error.command': 'Komut çalıştırılamadı.',
        'error.createFile': 'Dosya oluşturulamadı.',
      },
    };

    /**
     * The languages this panel adds to the Harness's own language list.
     *
     * English and Chinese ship with the Harness, so only the rest are added
     * here. Each one names the language it falls back to, and every chain ends
     * at English, which is what the locale service requires of a language that
     * joins the catalog. A language another plugin already offered is left
     * alone: the dictionary still applies, and the catalog keeps one entry.
     */
    const LANGUAGES = [
      { id: 'zh-TW', label: '繁體中文', fallback: 'zh' },
      { id: 'ja', label: '日本語', fallback: 'en' },
      { id: 'ko', label: '한국어', fallback: 'en' },
      { id: 'fr', label: 'Français', fallback: 'en' },
      { id: 'de', label: 'Deutsch', fallback: 'en' },
      { id: 'es', label: 'Español', fallback: 'en' },
      { id: 'ru', label: 'Русский', fallback: 'en' },
      { id: 'pt-BR', label: 'Português (Brasil)', fallback: 'en' },
      { id: 'it', label: 'Italiano', fallback: 'en' },
      { id: 'tr', label: 'Türkçe', fallback: 'en' },
    ];

    /** One entry of a directory listing. */
    const entrySchema = z.object({
      name: z.string(),
      path: z.string(),
      kind: z.enum(['file', 'directory', 'other']),
      size: z.number().optional(),
      modified: z.number().optional(),
      mime: z.string().optional(),
      hidden: z.boolean(),
    });

    /** The result of one directory listing. */
    const listingSchema = z.object({
      path: z.string(),
      parent: z.string().nullable(),
      home: z.string(),
      entries: z.array(entrySchema),
      truncated: z.boolean(),
    });

    /**
     * The Remote contribution this half mounts: the Host service's verbs, with
     * the wire fields their arguments travel under.
     */
    const REMOTE = {
      package: '@local/dsh-host-file-explorer',
      descriptors: [
        {
          id: '@local/dsh-host-file-explorer#hostFiles/roots',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'roots',
          invocation: { kind: 'direct' },
          parameters: [],
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/roots:result',
            create: () => z.array(z.string()),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/list',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'list',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/list:path',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/list:result',
            create: () => listingSchema,
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/stat',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'stat',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/stat:path',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/stat:result',
            create: () => z.object({
              path: z.string(),
              kind: z.enum(['file', 'directory', 'other']),
              size: z.number().optional(),
              modified: z.number().optional(),
              mime: z.string().optional(),
            }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/read',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'read',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/read:path',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/read:result',
            create: () => z.object({
              path: z.string(),
              size: z.number(),
              modified: z.number().optional(),
              binary: z.boolean(),
              truncated: z.boolean(),
              text: z.string(),
            }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/inspect',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'inspect',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/inspect:path',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/inspect:result',
            create: () => z.object({
              path: z.string(),
              kind: z.enum(['image', 'text', 'binary']),
              mime: z.string().optional(),
              size: z.number(),
              modified: z.number().optional(),
            }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/mkdir',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'mkdir',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/mkdir:path',
                create: () => z.string(),
              },
            },
            {
              name: 'name',
              wire: 'name',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/mkdir:name',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/mkdir:result',
            create: () => z.object({ path: z.string() }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/mkdirp',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'mkdirp',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/mkdirp:path',
                create: () => z.string(),
              },
            },
            {
              name: 'relative',
              wire: 'relative',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/mkdirp:relative',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/mkdirp:result',
            create: () => z.object({ path: z.string() }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/upload',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'upload',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/upload:path',
                create: () => z.string(),
              },
            },
            {
              name: 'name',
              wire: 'name',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/upload:name',
                create: () => z.string(),
              },
            },
            {
              name: 'data',
              wire: 'data',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/upload:data',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/upload:result',
            create: () => z.object({ path: z.string(), size: z.number() }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/createFile',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'createFile',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/createFile:path',
                create: () => z.string(),
              },
            },
            {
              name: 'name',
              wire: 'name',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/createFile:name',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/createFile:result',
            create: () => z.object({
              path: z.string(),
              name: z.string(),
              size: z.number(),
            }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/rename',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'rename',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/rename:path',
                create: () => z.string(),
              },
            },
            {
              name: 'name',
              wire: 'name',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/rename:name',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/rename:result',
            create: () => z.object({ path: z.string(), name: z.string() }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/deleteEntry',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'deleteEntry',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/deleteEntry:path',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/deleteEntry:result',
            create: () => z.object({ path: z.string() }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/search',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'search',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/search:path',
                create: () => z.string(),
              },
            },
            {
              name: 'query',
              wire: 'query',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/search:query',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/search:result',
            create: () => z.object({
              path: z.string(),
              entries: z.array(entrySchema),
              truncated: z.boolean(),
            }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/git',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'git',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/git:path',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/git:result',
            create: () => z.object({
              path: z.string(),
              root: z.string(),
              branch: z.string(),
              changes: z.array(z.object({
                status: z.string(),
                path: z.string(),
              })),
            }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/exec',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'exec',
          invocation: { kind: 'direct' },
          parameters: [
            {
              name: 'path',
              wire: 'path',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/exec:path',
                create: () => z.string(),
              },
            },
            {
              name: 'command',
              wire: 'command',
              source: 'json',
              codec: {
                mode: 'strict',
                typeSymbol: '@local/dsh-host-file-explorer#hostFiles/exec:command',
                create: () => z.string(),
              },
            },
          ],
          cancellation: { parameter: 'signal' },
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/exec:result',
            create: () => z.object({
              command: z.string(),
              code: z.number(),
              stdout: z.string(),
              stderr: z.string(),
            }),
          },
        },
        {
          id: '@local/dsh-host-file-explorer#hostFiles/limits',
          service: NAMESPACE,
          namespace: NAMESPACE,
          method: 'limits',
          invocation: { kind: 'direct' },
          parameters: [],
          result: {
            mode: 'strict',
            typeSymbol: '@local/dsh-host-file-explorer#hostFiles/limits:result',
            create: () => z.object({ maxBytes: z.number() }),
          },
        },
      ],
    };

    /** One byte count, in the unit a reader expects. */
    function formatBytes(size) {
      if (typeof size !== 'number' || !Number.isFinite(size)) return '';
      if (size < 1024) return `${size} B`;
      const units = ['KiB', 'MiB', 'GiB', 'TiB'];
      let value = size / 1024;
      let unit = 0;
      while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit += 1;
      }
      return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
    }

    /** One modification time, in the reader's own locale. */
    function formatTime(modified) {
      if (typeof modified !== 'number' || !Number.isFinite(modified)) return '';
      return new Date(modified).toLocaleString();
    }

    /**
     * The directory that holds one path.
     *
     * @param path - a file or directory path.
     * @returns the path without its last segment.
     */
    function parentDirectory(path) {
      const value = String(path ?? '').replace(/[\\/]+$/, '');
      const at = Math.max(value.lastIndexOf('/'), value.lastIndexOf('\\'));
      return at > 0 ? value.slice(0, at) : value;
    }

    /**
     * One path expressed relative to a directory.
     *
     * @param base - the directory the reader is in.
     * @param target - the path to describe.
     * @returns the relative path, or the target itself across volumes.
     */
    function relativePath(base, target) {
      const root = String(base ?? '').replace(/[\\/]+$/, '');
      const text = String(target ?? '');
      if (root === '' || text === '') return text;
      const separator = root.includes('\\') && !root.includes('/') ? '\\' : '/';
      const from = root.split(/[\\/]+/).filter((part) => part !== '');
      const to = text.split(/[\\/]+/).filter((part) => part !== '');
      if (from.length > 0 && to.length > 0
        && from[0].endsWith(':') && to[0].endsWith(':')
        && from[0].toLowerCase() !== to[0].toLowerCase()) return text;
      let index = 0;
      while (index < from.length && index < to.length && from[index] === to[index]) index += 1;
      const parts = [];
      for (let step = index; step < from.length; step += 1) parts.push('..');
      parts.push(...to.slice(index));
      return parts.length === 0 ? '.' : parts.join(separator);
    }

    /**
     * The number of columns the shell lays out on its own.
     *
     * The shell owns the left sidebar, the centre and the right bar. A column
     * beside them belongs to a plugin that asked for one of its own.
     */
    const SHELL_COLUMNS = 3;

    /**
     * Split a list of grid tracks into the tracks themselves.
     *
     * A track may hold a function such as `minmax(0px, 1fr)`, whose arguments
     * are separated by a space of their own, so the split follows the
     * parentheses rather than the spaces.
     *
     * @param value - the value of a `grid-template-columns` property.
     * @returns the tracks of that value.
     */
    function splitTracks(value) {
      const tracks = [];
      let depth = 0;
      let current = '';
      for (const character of String(value ?? '')) {
        if (character === '(') depth += 1;
        if (character === ')') depth = Math.max(0, depth - 1);
        if (character === ' ' && depth === 0) {
          if (current !== '') {
            tracks.push(current);
            current = '';
          }
          continue;
        }
        current += character;
      }
      if (current !== '') tracks.push(current);
      return tracks;
    }

    /**
     * Keep the column beside the shell's own out of the layout, for good.
     *
     * The shell lays out three columns of its own — the left sidebar, the
     * centre and the right bar — and a plugin that wants a column of its own
     * adds a fourth one and writes the track it sits in. This browser carries
     * what that column used to carry, so the column is not wanted at all: it
     * stays hidden for as long as the plugin is loaded, not only while the
     * file page is open.
     *
     * The track list is set through a stylesheet of this plugin's own: the
     * plugin that wrote the track watches the list and writes it again, so a
     * list written from here would be fought over. A mutation observer picks
     * up a column mounted after this one, and follows the shell when it
     * resizes its own tracks.
     *
     * @returns a function that puts the column and the shell back.
     */
    function removeTheRightPanel() {
      if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return () => {};
      const style = document.createElement('style');
      style.textContent = '[data-hfe-shell-grid]{grid-template-columns:var(--hfe-shell-columns)!important;grid-auto-columns:0!important}';
      document.head.appendChild(style);
      const hidden = new Map();
      const columns = new Map();
      const hide = (element) => {
        if (!hidden.has(element)) hidden.set(element, element.style.display);
        element.style.display = 'none';
      };
      let grid = null;
      let gridObserver = null;
      let scheduled = false;

      function schedule() {
        if (scheduled) return;
        scheduled = true;
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(sync);
        else setTimeout(sync, 0);
      }

      function attach(found) {
        if (found === grid) return;
        if (grid !== null) {
          grid.removeAttribute('data-hfe-shell-grid');
          grid.style.removeProperty('--hfe-shell-columns');
          gridObserver?.disconnect();
        }
        grid = found;
        if (grid !== null) {
          gridObserver = new MutationObserver(schedule);
          gridObserver.observe(grid, {
            attributes: true,
            attributeFilter: ['style'],
            childList: true,
          });
        }
      }

      function sync() {
        scheduled = false;
        attach(document.querySelector('[data-rightbar-col]')?.parentElement ?? null);
        if (grid === null) return;
        const tracks = splitTracks(grid.style.gridTemplateColumns);
        if (tracks.length > SHELL_COLUMNS) {
          const width = tracks.slice(0, SHELL_COLUMNS).join(' ');
          if (grid.style.getPropertyValue('--hfe-shell-columns') !== width) {
            grid.style.setProperty('--hfe-shell-columns', width);
          }
          if (!grid.hasAttribute('data-hfe-shell-grid')) grid.setAttribute('data-hfe-shell-grid', '');
        } else if (grid.hasAttribute('data-hfe-shell-grid')) {
          grid.removeAttribute('data-hfe-shell-grid');
        }
        for (const child of grid.children) {
          const start = Number.parseInt(getComputedStyle(child).gridColumnStart, 10);
          if (!Number.isFinite(start) || start <= SHELL_COLUMNS) continue;
          if (!columns.has(child)) columns.set(child, child.getBoundingClientRect().left);
          hide(child);
        }
        for (const element of columns.keys()) {
          if (!element.isConnected) columns.delete(element);
        }
        const widths = [...columns.values()];
        for (const child of grid.children) {
          if (getComputedStyle(child).position !== 'absolute') continue;
          const left = child.getBoundingClientRect().left;
          const beside = widths.some((width) => Math.abs(width - left) <= 12);
          if (!beside && !child.classList.contains('sol-exp-resize-handle')) continue;
          hide(child);
        }
      }

      // The shell renders its grid after this half is loaded, and a plugin
      // may replace it later. The document observer therefore only looks for
      // the grid until it is there; the grid's own observer follows the
      // tracks and the columns inside it.
      const observer = new MutationObserver(() => {
        if (grid === null || !grid.isConnected) sync();
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      sync();
      return () => {
        observer.disconnect();
        gridObserver?.disconnect();
        if (grid !== null) {
          grid.removeAttribute('data-hfe-shell-grid');
          grid.style.removeProperty('--hfe-shell-columns');
        }
        style.remove();
        for (const [element, display] of hidden) element.style.display = display;
      };
    }

    /**
     * The address one host file is served under.
     *
     * The Harness serves host files to the page over its own authenticated
     * file route, so the browser may fetch the bytes with the same session the
     * page already holds. The route answers with the file's own content type,
     * which is what lets an image be shown and a download keep its name.
     *
     * @param path - the absolute host path.
     * @returns the file's URL, or undefined when the page has no address base.
     */
    function fileUrl(path) {
      if (typeof document === 'undefined') return undefined;
      const base = document.baseURI;
      if (typeof base !== 'string' || base.length === 0) return undefined;
      return new URL(`api/file?path=${encodeURIComponent(path)}`, base).href;
    }

    /**
     * One file's bytes, as canonical base64.
     *
     * The Host admits the same canonical base64 the Harness's own attachment
     * endpoints admit, and the conversion runs in slices: one call to
     * `String.fromCharCode` over a whole file would blow the argument limit
     * long before the file itself is large.
     *
     * @param file - the file the browser picked.
     * @returns the file's bytes, base64 encoded.
     */
    async function readAsBase64(file) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = '';
      const slice = 0x8000;
      for (let offset = 0; offset < bytes.length; offset += slice) {
        binary += String.fromCharCode.apply(null, bytes.subarray(offset, offset + slice));
      }
      return btoa(binary);
    }

    /**
     * The image extensions the page renders inline.
     *
     * The Host names each file's content type; this table only answers for a
     * file the Host named no type for.
     */
    const IMAGE_EXTENSIONS = new Set([
      'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'bmp', 'ico', 'svg', 'tif', 'tiff', 'heic',
    ]);

    /**
     * Whether one file can be shown as an image.
     *
     * The Host names each file's content type, and the browser's file route
     * serves the same type. When the Host named none, the extension decides,
     * so a picture still previews while the Host half catches up.
     *
     * @param mime - the content type the Host reported, if any.
     * @param name - the file name.
     * @returns true when the browser may render the file inline.
     */
    function isImage(mime, name) {
      if (typeof mime === 'string' && mime.length > 0) return mime.startsWith('image/');
      const extension = String(name ?? '').split('.').pop()?.toLowerCase() ?? '';
      return IMAGE_EXTENSIONS.has(extension);
    }

    /**
     * The key the preview's wrap preference is stored under.
     *
     * The preference belongs to the browser, not to the host: it says how this
     * reader wants long lines shown, and it has to survive a reload.
     */
    const WRAP_STORAGE_KEY = 'dsh-host-file-explorer:wrap';

    /** How many uploads travel at the same time. */
    const MAX_CONCURRENT_UPLOADS = 4;

    /** The most files one drop may carry. */
    const MAX_DROPPED_FILES = 200;

    /** The width under which the panel shows one column instead of two. */
    const NARROW_WIDTH = 720;

    /**
     * The panel's own stylesheet.
     *
     * The panel draws itself with inline styles, which cannot say what a
     * pointer needs: the hover of a row, the focus ring of a button, the
     * overlay that appears while files hover over the panel. One style
     * element carries those rules, and it is added once per document.
     */
    const STYLE_ID = 'dsh-host-file-explorer-style';
    const CSS = `
.hfe-btn { transition: background-color .12s ease, border-color .12s ease; }
.hfe-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-3); }
.hfe-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.hfe-row:hover { background: var(--dsw-alias-bg-layer-2); }
.hfe-tab { transition: background-color .12s ease, color .12s ease; }
.hfe-tab:hover { background: var(--dsw-alias-bg-layer-2); }
.hfe-menu-item { transition: background-color .12s ease; }
.hfe-menu-item:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-3); }
.hfe-menu-item:disabled { opacity: .45; }
.hfe-row:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
.hfe-bar-track { height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-3); overflow: hidden; }
.hfe-bar-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); }
.hfe-drop { position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; padding: 16px; border: 2px dashed var(--dsw-alias-brand-primary); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 84%, transparent); pointer-events: none; }
.hfe-drop-box { padding: 12px 18px; border-radius: 10px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); font-size: 13px; color: var(--dsw-alias-label-primary); text-align: center; }
@media (prefers-reduced-motion: reduce) { .hfe-btn { transition: none; } }
`;

    if (typeof document !== 'undefined' && document.getElementById(STYLE_ID) === null) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }

    /**
     * One file's extension, lowercased, without the dot.
     *
     * @param name - the file name.
     * @returns the extension, or an empty string when the name carries none.
     */
    function extensionOf(name) {
      const text = String(name ?? '');
      const dot = text.lastIndexOf('.');
      if (dot <= 0 || dot === text.length - 1) return '';
      return text.slice(dot + 1).toLowerCase();
    }

    /**
     * What one directory holds, in numbers a reader can compare.
     *
     * The counts and the type breakdown come from the listing the Host
     * already sent, so the panel can show them without asking again.
     *
     * @param entries - the listing's entries.
     * @returns the counts, the total size, and the largest file types.
     */
    function summarize(entries) {
      const summary = { files: 0, folders: 0, others: 0, bytes: 0, types: [] };
      const types = new Map();
      for (const entry of entries) {
        if (entry.kind === 'directory') {
          summary.folders += 1;
          continue;
        }
        if (entry.kind !== 'file') {
          summary.others += 1;
          continue;
        }
        summary.files += 1;
        const size = typeof entry.size === 'number' ? entry.size : 0;
        summary.bytes += size;
        const label = extensionOf(entry.name);
        const current = types.get(label) ?? { label, count: 0, bytes: 0 };
        current.count += 1;
        current.bytes += size;
        types.set(label, current);
      }
      summary.types = [...types.values()]
        .sort((left, right) => right.bytes - left.bytes || right.count - left.count || left.label.localeCompare(right.label))
        .slice(0, 6);
      return summary;
    }

    /**
     * One CSV cell, quoted the way RFC 4180 asks for.
     *
     * @param value - the cell's value.
     * @returns the cell as it is written.
     */
    function csvCell(value) {
      const text = String(value ?? '');
      return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    }

    /**
     * One directory listing, as CSV.
     *
     * The file starts with a byte order mark, so a spreadsheet opens it as
     * UTF-8 instead of guessing the encoding.
     *
     * @param entries - the listing's entries.
     * @returns the listing as text.
     */
    function buildCsv(entries) {
      const rows = [['name', 'path', 'kind', 'size', 'modified', 'mime'].map(csvCell).join(',')];
      for (const entry of entries) {
        rows.push([
          entry.name,
          entry.path,
          entry.kind,
          entry.size ?? '',
          typeof entry.modified === 'number' ? new Date(entry.modified).toISOString() : '',
          entry.mime ?? '',
        ].map(csvCell).join(','));
      }
      return `\ufeff${rows.join('\r\n')}\r\n`;
    }

    /**
     * One directory listing, as JSON.
     *
     * The payload says which directory it describes and what it holds, so the
     * file is readable without the page that wrote it.
     *
     * @param entries - the listing's entries.
     * @param path - the directory the listing describes.
     * @returns the listing as text.
     */
    function buildJson(entries, path) {
      const summary = summarize(entries);
      return JSON.stringify({
        exportedAt: new Date().toISOString(),
        path,
        totals: {
          files: summary.files,
          folders: summary.folders,
          bytes: summary.bytes,
        },
        entries,
      }, null, 2);
    }

    /**
     * Hand one generated file to the browser as a download.
     *
     * The bytes never travel over the Remote channel: the page assembles the
     * listing itself and gives the browser a local address for it.
     *
     * @param name - the name the file is saved under.
     * @param text - the file's content.
     * @param mime - the file's content type.
     */
    function downloadText(name, text, mime) {
      if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
      const blob = new Blob([text], { type: mime });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      anchor.rel = 'noopener';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    /**
     * The files one drop carries, folders included.
     *
     * A dropped folder is walked, so the tree it holds arrives as the tree it
     * was; every file carries the path it had inside that tree.
     *
     * @param items - the drop's items.
     * @returns the files, each with the path it had inside the drop.
     */
    async function collectDroppedFiles(items) {
      if (items === null || items === undefined) return [];
      const collected = [];
      const walk = async (entry, prefix) => {
        if (entry === null || entry === undefined) return;
        if (entry.isFile) {
          const file = await new Promise((resolve) => entry.file(resolve));
          if (file !== null) collected.push({ file, path: prefix === '' ? '' : `${prefix}/${file.name}` });
          return;
        }
        if (!entry.isDirectory) return;
        const reader = entry.createReader();
        for (;;) {
          const children = await new Promise((resolve) => reader.readEntries(resolve));
          if (children.length === 0) break;
          for (const child of children) {
            await walk(child, prefix === '' ? entry.name : `${prefix}/${entry.name}`);
          }
        }
      };
      const jobs = [];
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
        if (entry !== null && entry !== undefined) {
          jobs.push(walk(entry, ''));
          continue;
        }
        const file = item.getAsFile ? item.getAsFile() : null;
        if (file !== null) collected.push({ file, path: '' });
      }
      await Promise.all(jobs);
      return collected.slice(0, MAX_DROPPED_FILES);
    }

    /**
     * Whether the reader wants long lines wrapped.
     *
     * @returns true when the preview wraps long lines.
     */
    function readWrapPreference() {
      try {
        return window.localStorage.getItem(WRAP_STORAGE_KEY) === 'on';
      } catch {
        return false;
      }
    }

    /** The sidebar's button glyph: a folder, filled while its panel is open. */
    function FileExplorerIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 18;
      const fill = props.active === true
        ? 'var(--dsw-alias-brand-primary)'
        : 'var(--dsw-alias-label-secondary)';
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      }, h('path', {
        d: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h4.2c.4 0 .78.16 1.06.44L11.5 7.2h8A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z',
        fill,
      }));
    }

    /** The panel: the directory listing beside the preview of one file. */
    function FileExplorerPage(props) {
      const t = props.t;
      const api = props.api;
      const [directory, setDirectory] = useState('');
      const [input, setInput] = useState('');
      const [listing, setListing] = useState(null);
      const [status, setStatus] = useState('loading');
      const [error, setError] = useState('');
      const [roots, setRoots] = useState([]);
      const [selected, setSelected] = useState(null);
      const [preview, setPreview] = useState(null);
      const [previewStatus, setPreviewStatus] = useState('idle');
      const [revision, setRevision] = useState(0);
      const [maxBytes, setMaxBytes] = useState(null);
      const [imageFailed, setImageFailed] = useState(false);
      const [uploading, setUploading] = useState(false);
      const [uploadNote, setUploadNote] = useState('');
      const [uploadFailed, setUploadFailed] = useState(false);
      const [uploadProgress, setUploadProgress] = useState(null);
      const [inspected, setInspected] = useState(null);
      const [wrap, setWrap] = useState(readWrapPreference);
      const [dragging, setDragging] = useState(false);
      const [narrow, setNarrow] = useState(false);
      const [newName, setNewName] = useState('');
      const [newKind, setNewKind] = useState(null);
      const [creating, setCreating] = useState(false);
      const [createError, setCreateError] = useState('');
      const [searchQuery, setSearchQuery] = useState('');
      const [searchOpen, setSearchOpen] = useState(false);
      const [searchResults, setSearchResults] = useState(null);
      const [searching, setSearching] = useState(false);
      const [searchError, setSearchError] = useState('');
      const [gitOpen, setGitOpen] = useState(false);
      const [gitStatus, setGitStatus] = useState('idle');
      const [gitInfo, setGitInfo] = useState(null);
      const [gitError, setGitError] = useState('');
      const [terminalOpen, setTerminalOpen] = useState(false);
      const [command, setCommand] = useState('');
      const [commandOutput, setCommandOutput] = useState([]);
      const [commandRunning, setCommandRunning] = useState(false);
      const [terminalDir, setTerminalDir] = useState('');
      const [activeTab, setActiveTab] = useState('list');
      const [menu, setMenu] = useState(null);
      const [dialog, setDialog] = useState(null);
      const [toast, setToast] = useState('');
      const listingRequest = useRef(0);
      const previewRequest = useRef(0);
      const fileInput = useRef(null);
      const terminalInput = useRef(null);
      const rootRef = useRef(null);
      const dragDepth = useRef(0);
      const started = useRef(false);

      /**
       * The directory the session in front of the browser works in.
       *
       * This is the project the person is in, and it is the directory the
       * sidebar shows its tree of. The panel opens there when it has no
       * directory of its own yet; a session that holds none leaves the Host to
       * answer with the directory the Harness itself runs in.
       *
       * @param sessions - the sessions service the app hands to the panel.
       * @returns the session's working directory, or an empty string.
       */
      const sessionDirectory = (sessions) => {
        const snapshot = sessions?.list?.getSnapshot?.();
        if (snapshot === undefined || snapshot === null) return '';
        const rows = Object.values(snapshot.byId ?? {});
        const held = rows.find((row) => (row?.retainedBy?.mainView ?? 0) > 0);
        const cwd = held?.cwd ?? '';
        return typeof cwd === 'string' ? cwd : '';
      };

      /**
       * The panel's own width decides whether it shows one column or two.
       *
       * A hidden panel reports no width at all, so the last real measurement
       * is kept rather than replaced by a guess.
       */
      useEffect(() => {
        const element = rootRef.current;
        if (element === null || typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver((entries) => {
          const width = entries[0]?.contentRect.width ?? 0;
          if (width > 0) setNarrow(width < NARROW_WIDTH);
        });
        observer.observe(element);
        return () => observer.disconnect();
      }, []);

      useEffect(() => {
        let cancelled = false;
        api.roots().then((paths) => {
          if (!cancelled) setRoots(paths);
        }).catch(() => {});
        return () => {
          cancelled = true;
        };
      }, [api]);

      /**
       * Open the directory the session in front of the browser works in.
       *
       * The session list arrives after the panel does, so the directory is
       * looked for a few times and taken as soon as it is there. A person who
       * has already navigated somewhere else keeps what they chose.
       */
      useEffect(() => {
        const sessions = props.sessions;
        if (sessions === undefined || sessions === null) return undefined;
        let timer = null;
        let attempts = 0;
        const look = () => {
          attempts += 1;
          const path = sessionDirectory(sessions);
          if (path !== '') {
            if (!started.current) {
              started.current = true;
              setDirectory(path);
            }
            return;
          }
          if (attempts < 20) timer = setTimeout(look, 250);
        };
        look();
        return () => {
          if (timer !== null) clearTimeout(timer);
        };
      }, [props.sessions]);

      useEffect(() => {
        let cancelled = false;
        api.limits().then((result) => {
          if (!cancelled) setMaxBytes(result.maxBytes);
        }).catch(() => {});
        return () => {
          cancelled = true;
        };
      }, [api]);

      useEffect(() => {
        const request = ++listingRequest.current;
        setStatus('loading');
        setError('');
        api.list(directory).then((result) => {
          if (request !== listingRequest.current) return;
          setListing(result);
          setInput(result.path);
          setStatus('ready');
        }).catch((cause) => {
          if (request !== listingRequest.current) return;
          setListing(null);
          setStatus('error');
          setError(cause?.message ?? String(cause));
        });
      }, [api, directory, revision]);

      const open = useCallback((path) => {
        started.current = true;
        setDirectory(path);
        setSelected(null);
        setPreview(null);
        setInspected(null);
        setPreviewStatus('idle');
        setSearchResults(null);
        setSearchError('');
        setMenu(null);
        setDialog(null);
      }, []);

      const refresh = useCallback(() => {
        setRevision((value) => value + 1);
      }, []);

      /**
       * Show one file: what it holds, and then what is inside it.
       *
       * The Host reads the file's first bytes and says whether it holds a
       * picture, text, or something else; the page then knows how to show it.
       * A file that cannot be probed falls back to what its name suggests.
       */
      const select = useCallback((entry) => {
        setSelected(entry);
        setPreview(null);
        setInspected(null);
        setImageFailed(false);
        if (entry.kind !== 'file') {
          setPreviewStatus('idle');
          return;
        }
        const request = ++previewRequest.current;
        setPreviewStatus('loading');
        api.inspect(entry.path).then((result) => {
          if (request !== previewRequest.current) return;
          setInspected(result);
          const served = isImage(entry.mime, entry.name);
          if (result.kind === 'image') {
            setPreviewStatus(served ? 'image' : 'image-unserved');
            return;
          }
          if (result.kind === 'binary') {
            setPreviewStatus('binary');
            return;
          }
          api.read(entry.path).then((read) => {
            if (request !== previewRequest.current) return;
            setPreview(read);
            setPreviewStatus(read.binary ? 'binary' : 'ready');
          }).catch((cause) => {
            if (request !== previewRequest.current) return;
            setPreview(null);
            setPreviewStatus('error');
            setError(cause?.message ?? String(cause));
          });
        }).catch(() => {
          if (request !== previewRequest.current) return;
          if (isImage(entry.mime, entry.name)) {
            setPreviewStatus('image');
            return;
          }
          api.read(entry.path).then((read) => {
            if (request !== previewRequest.current) return;
            setPreview(read);
            setPreviewStatus(read.binary ? 'binary' : 'ready');
          }).catch((cause) => {
            if (request !== previewRequest.current) return;
            setPreview(null);
            setPreviewStatus('error');
            setError(cause?.message ?? String(cause));
          });
        });
      }, [api]);

      /**
       * Stop previewing the file that is shown.
       */
      const closePreview = useCallback(() => {
        setSelected(null);
        setPreview(null);
        setInspected(null);
        setPreviewStatus('idle');
        setImageFailed(false);
      }, []);

      /**
       * Preview one file, or stop previewing it when it is already shown.
       *
       * The preview belongs to the selection: a second click on the same file
       * puts the pane away, so the listing can have the whole width again.
       *
       * @param entry - the file the reader clicked.
       */
      const toggleSelect = useCallback((entry) => {
        if (selected !== null && selected.path === entry.path) {
          closePreview();
          return;
        }
        select(entry);
      }, [closePreview, select, selected]);

      /**
       * Create one file or one folder in the directory that is open.
       *
       * The name is a single path segment, so what is created stays inside the
       * directory the page is showing, and a name that is already taken is
       * never replaced: the Host refuses the write and the page says so.
       *
       * @param kind - 'file' for a new file, 'directory' for a new folder.
       */
      const createEntry = useCallback((kind) => {
        const name = newName.trim();
        if (name === '' || kind === null) return;
        setCreating(true);
        setCreateError('');
        const call = kind === 'directory' ? api.mkdir(directory, name) : api.createFile(directory, name);
        call.then(() => {
          setNewName('');
          setNewKind(null);
          setCreating(false);
          refresh();
        }).catch((cause) => {
          setCreating(false);
          setCreateError(cause?.message ?? String(cause));
        });
      }, [api, directory, newName, refresh]);

      /**
       * Look for the files whose name holds what was typed.
       *
       * The search runs under the directory that is open, so it answers the
       * question the listing cannot: where is that file, in this tree?
       */
      const runSearch = useCallback(() => {
        const query = searchQuery.trim();
        if (query === '') return;
        setSearching(true);
        setSearchError('');
        api.search(directory, query).then((result) => {
          setSearching(false);
          setSearchResults(result);
        }).catch((cause) => {
          setSearching(false);
          setSearchError(cause?.message ?? String(cause));
        });
      }, [api, directory, searchQuery]);

      /**
       * Read the repository status of the directory that is open.
       */
      const loadGit = useCallback(() => {
        setGitStatus('loading');
        setGitError('');
        api.git(directory).then((result) => {
          setGitStatus('ready');
          setGitInfo(result);
        }).catch((cause) => {
          setGitStatus('error');
          setGitInfo(null);
          setGitError(cause?.message ?? String(cause));
        });
      }, [api, directory]);

      /**
       * Run one command in the directory that is open and print what it said.
       *
       * The command is the one the person wrote, so it runs in a shell of its
       * own, in the folder the page is showing, and the Host bounds the run.
       */
      const runCommand = useCallback(() => {
        const line = command.trim();
        if (line === '') return;
        const cwd = terminalDir !== '' ? terminalDir : (listing?.path ?? directory);
        setCommandRunning(true);
        api.exec(cwd, line).then((result) => {
          setCommandRunning(false);
          setCommandOutput((items) => [...items, result].slice(-50));
          setCommand('');
        }).catch((cause) => {
          setCommandRunning(false);
          setCommandOutput((items) => [...items, {
            command: line,
            code: 1,
            stdout: '',
            stderr: cause?.message ?? String(cause),
          }].slice(-50));
        });
      }, [api, command, directory, listing, terminalDir]);

      /**
       * Hand files to the host, a few at a time.
       *
       * Each file becomes one Remote call carrying its bytes as base64, which
       * is the same wire form the Harness's own attachment endpoints use. A
       * file that is larger than one upload may carry is refused before its
       * bytes are read, and the listing is refreshed once the last file has
       * landed.
       *
       * The uploads travel in parallel, a few at a time: a drop of many files
       * should not open one connection per file, and the panel says how far
       * the drop has come.
       *
       * @param entries - the files to send, each with the path it had.
       */
      const uploadEntries = useCallback(async (entries) => {
        const files = entries ?? [];
        if (files.length === 0) return;
        const base = listing?.path ?? directory;
        setUploading(true);
        setUploadNote('');
        setUploadFailed(false);
        setUploadProgress({ done: 0, total: files.length });
        let done = 0;
        let skipped = 0;
        let renamed = 0;
        const failures = [];
        const queue = files.slice();
        const worker = async () => {
          for (;;) {
            const entry = queue.shift();
            if (entry === undefined) return;
            const segments = entry.path === '' ? [] : entry.path.split('/');
            const name = segments.pop() ?? entry.file.name;
            try {
              if (maxBytes !== null && entry.file.size > maxBytes) {
                throw new Error(`${entry.file.name}: ${t('label.uploadTooLarge')}`);
              }
              let target = base;
              if (segments.length > 0) {
                const created = await api.mkdirp(base, segments.join('/'));
                target = created.path;
              }
              const data = await readAsBase64(entry.file);
              const result = await api.upload(target, name, data);
              if (result?.deduplicated === true) skipped += 1;
              else if (result?.name !== undefined && result.name !== name) renamed += 1;
            } catch (cause) {
              failures.push(`${entry.file.name}: ${cause?.message ?? String(cause)}`);
            }
            done += 1;
            setUploadProgress({ done, total: files.length });
          }
        };
        try {
          const workers = [];
          for (let index = 0; index < Math.min(MAX_CONCURRENT_UPLOADS, files.length); index += 1) {
            workers.push(worker());
          }
          await Promise.all(workers);
          const parts = [t('label.uploaded', { count: files.length - skipped - renamed })];
          if (skipped > 0) parts.push(t('label.uploadSkipped', { count: skipped }));
          if (renamed > 0) parts.push(t('label.uploadRenamed', { count: renamed }));
          if (failures.length > 0) {
            setUploadFailed(true);
            parts.push(`${t('error.upload')} ${failures.join('; ')}`);
          }
          setUploadNote(parts.join(' '));
          refresh();
        } finally {
          setUploading(false);
          setUploadProgress(null);
        }
      }, [api, directory, listing, maxBytes, refresh, t]);

      /**
       * Hand the files the browser picked to the host.
       *
       * @param fileList - the files the file picker returned.
       */
      const upload = useCallback((fileList) => {
        const files = Array.from(fileList ?? []).map((file) => ({ file, path: '' }));
        return uploadEntries(files);
      }, [uploadEntries]);

      /**
       * Take the files a drop carries and send them to the host.
       *
       * @param event - the drop event.
       */
      const onDrop = useCallback((event) => {
        event.preventDefault();
        event.stopPropagation();
        dragDepth.current = 0;
        setDragging(false);
        const items = event.dataTransfer?.items ?? null;
        collectDroppedFiles(items).then((files) => {
          if (files.length > 0) uploadEntries(files);
        });
      }, [uploadEntries]);

      /**
       * Take the files a paste carries and send them to the host.
       *
       * @param event - the paste event.
       */
      const onPaste = useCallback((event) => {
        const files = [];
        const items = event.clipboardData?.items;
        if (items !== undefined) {
          for (let index = 0; index < items.length; index += 1) {
            const file = items[index].getAsFile?.();
            if (file !== null && file !== undefined) files.push({ file, path: '' });
          }
        }
        if (files.length === 0) return;
        event.preventDefault();
        uploadEntries(files);
      }, [uploadEntries]);

      /**
       * Show that files hover over the panel.
       *
       * @param event - the drag event.
       */
      const onDragOver = useCallback((event) => {
        if (event.dataTransfer?.types?.includes?.('Files') !== true) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }, []);

      /**
       * Note that files entered the panel.
       *
       * @param event - the drag event.
       */
      const onDragEnter = useCallback((event) => {
        if (event.dataTransfer?.types?.includes?.('Files') !== true) return;
        event.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
      }, []);

      /**
       * Note that files left the panel.
       *
       * @param event - the drag event.
       */
      const onDragLeave = useCallback((event) => {
        event.preventDefault();
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragging(false);
      }, []);

      /**
       * Whether the reader wants long lines wrapped.
       */
      const toggleWrap = useCallback(() => {
        setWrap((value) => {
          const next = !value;
          try {
            window.localStorage.setItem(WRAP_STORAGE_KEY, next ? 'on' : 'off');
          } catch {
            // the browser keeps no preference; the choice lasts this session
          }
          return next;
        });
      }, []);

      /**
       * Hand one listing to the browser as a file.
       *
       * @param format - 'csv' or 'json'.
       */
      const exportListing = useCallback((format) => {
        const entries = listing?.entries ?? [];
        if (entries.length === 0) return;
        const stem = (listing?.path ?? 'files').replace(/[\\/]+$/, '').split(/[\\/]/).pop() || 'files';
        if (format === 'json') {
          downloadText(`${stem}.json`, buildJson(entries, listing?.path ?? ''), 'application/json');
          return;
        }
        downloadText(`${stem}.csv`, buildCsv(entries), 'text/csv');
      }, [listing]);

      /**
       * Hand one file to the browser as a download.
       *
       * The bytes travel over the Harness's own authenticated file route, so
       * the browser saves them under the name the listing shows.
       */
      const download = useCallback((entry) => {
        const url = fileUrl(entry.path);
        if (url === undefined) return;
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = entry.name;
        anchor.rel = 'noopener';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      }, []);

      /** Whether one file is larger than a single download may carry. */
      const tooLarge = useCallback((entry) => {
        if (maxBytes === null || typeof entry.size !== 'number') return false;
        return entry.size > maxBytes;
      }, [maxBytes]);

      const current = listing?.path ?? directory;
      const rows = listing?.entries ?? [];
      const shownTab = terminalOpen ? activeTab : 'list';

      /**
       * Close the context menu on a click elsewhere, Escape, or a resize.
       */
      useEffect(() => {
        if (menu === null) return undefined;
        const onPointer = () => setMenu(null);
        const onKey = (event) => {
          if (event.key === 'Escape') setMenu(null);
        };
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', onPointer);
        window.addEventListener('scroll', onPointer, true);
        return () => {
          document.removeEventListener('mousedown', onPointer);
          document.removeEventListener('keydown', onKey, true);
          window.removeEventListener('keydown', onKey, true);
          window.removeEventListener('resize', onPointer);
          window.removeEventListener('scroll', onPointer, true);
        };
      }, [menu]);

      /**
       * Let Escape put a dialog away while it is not working.
       */
      useEffect(() => {
        if (dialog === null) return undefined;
        const onKey = (event) => {
          if (event.key === 'Escape' && dialog.busy !== true) setDialog(null);
        };
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('keydown', onKey, true);
        return () => {
          document.removeEventListener('keydown', onKey, true);
          window.removeEventListener('keydown', onKey, true);
        };
      }, [dialog]);

      /** Show a short confirmation, then let it fade away. */
      useEffect(() => {
        if (toast === '') return undefined;
        const timer = setTimeout(() => setToast(''), 2200);
        return () => clearTimeout(timer);
      }, [toast]);

      /** Put the cursor in the command line when its tab comes forward. */
      useEffect(() => {
        if (terminalOpen !== true || activeTab !== 'terminal') return undefined;
        const timer = setTimeout(() => terminalInput.current?.focus(), 0);
        return () => clearTimeout(timer);
      }, [activeTab, terminalOpen]);

      /**
       * Copy one string, falling back to a selection when the Clipboard API
       * is unavailable on a plain-HTTP page.
       *
       * @param text - the text to put on the clipboard.
       */
      const copyText = useCallback(async (text) => {
        let copied = false;
        try {
          if (navigator.clipboard?.writeText !== undefined) {
            await navigator.clipboard.writeText(text);
            copied = true;
          }
        } catch {
          copied = false;
        }
        if (!copied) {
          try {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            copied = document.execCommand('copy');
            area.remove();
          } catch {
            copied = false;
          }
        }
        setToast(copied ? t('label.copied') : t('label.copyFailed'));
      }, [t]);

      /**
       * Show the menu at the pointer, for one entry or for the open folder.
       *
       * @param event - the contextmenu event.
       * @param entry - the row that was right-clicked, or null for the folder.
       */
      const openMenu = useCallback((event, entry) => {
        event.preventDefault();
        event.stopPropagation();
        const base = listing?.path ?? directory;
        const targetDir = entry === null
          ? base
          : entry.kind === 'directory' ? entry.path : parentDirectory(entry.path);
        const width = 224;
        const height = 336;
        setMenu({
          x: Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8)),
          y: Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8)),
          entry,
          targetDir,
        });
      }, [directory, listing]);

      /** Bring the terminal tab forward, running in one directory. */
      const openTerminal = useCallback((path) => {
        setTerminalDir(path !== undefined && path !== '' ? path : (listing?.path ?? directory));
        setTerminalOpen(true);
        setActiveTab('terminal');
      }, [directory, listing]);

      /** Add the terminal tab, or remove it when it is already there. */
      const toggleTerminal = useCallback(() => {
        if (terminalOpen) {
          setTerminalOpen(false);
          setActiveTab('list');
          return;
        }
        setTerminalDir(listing?.path ?? directory);
        setTerminalOpen(true);
        setActiveTab('terminal');
      }, [directory, listing, terminalOpen]);

      /** Remove the terminal tab and fall back to the listing. */
      const closeTerminal = useCallback(() => {
        setTerminalOpen(false);
        setActiveTab('list');
      }, []);

      /** Open the dialog that asks for a name under one directory. */
      const openCreate = (targetDir, itemKind) => {
        setDialog({ kind: 'create', targetDir, itemKind, value: '', busy: false, error: '' });
      };

      /** Open the dialog that asks for a new name for one entry. */
      const openRename = (entry) => {
        setDialog({ kind: 'rename', target: entry, value: entry.name, busy: false, error: '' });
      };

      /** Open the confirmation that deletes one entry. */
      const openDelete = (entry) => {
        setDialog({ kind: 'delete', target: entry, busy: false, error: '' });
      };

      /** Read one entry's metadata and show it. */
      const openProperties = (entry) => {
        setDialog({ kind: 'properties', target: entry, status: 'loading', info: null, error: '' });
        api.stat(entry.path).then((info) => {
          setDialog((state) => state !== null && state.kind === 'properties' && state.target.path === entry.path
            ? { ...state, status: 'ready', info }
            : state);
        }).catch((cause) => {
          setDialog((state) => state !== null && state.kind === 'properties' && state.target.path === entry.path
            ? { ...state, status: 'error', error: cause?.message ?? String(cause) }
            : state);
        });
      };

      /**
       * Carry out the dialog's write: create, rename, or delete.
       *
       * A successful rename or delete drops the preview, and a rename or
       * delete that touches the open directory moves the page to where the
       * entry now lives.
       */
      const submitDialog = useCallback(() => {
        if (dialog === null || dialog.busy === true) return;
        const fail = (cause) => {
          setDialog((state) => state === null ? null : {
            ...state,
            busy: false,
            error: cause?.message ?? String(cause),
          });
        };
        if (dialog.kind === 'create') {
          const name = String(dialog.value).trim();
          if (name === '') return;
          setDialog((state) => state === null ? null : { ...state, busy: true, error: '' });
          const call = dialog.itemKind === 'directory'
            ? api.mkdir(dialog.targetDir, name)
            : api.createFile(dialog.targetDir, name);
          call.then(() => {
            setDialog(null);
            setSearchResults(null);
            refresh();
          }).catch(fail);
          return;
        }
        if (dialog.kind === 'rename') {
          const name = String(dialog.value).trim();
          if (name === '') return;
          setDialog((state) => state === null ? null : { ...state, busy: true, error: '' });
          api.rename(dialog.target.path, name).then((result) => {
            setDialog(null);
            setSelected(null);
            setPreview(null);
            setPreviewStatus('idle');
            setInspected(null);
            setSearchResults(null);
            if (directory === dialog.target.path) setDirectory(result.path);
            else refresh();
          }).catch(fail);
          return;
        }
        if (dialog.kind === 'delete') {
          setDialog((state) => state === null ? null : { ...state, busy: true, error: '' });
          api.deleteEntry(dialog.target.path).then(() => {
            setDialog(null);
            setSelected(null);
            setPreview(null);
            setPreviewStatus('idle');
            setInspected(null);
            setSearchResults(null);
            if (directory === dialog.target.path) {
              setDirectory(listing?.parent ?? listing?.home ?? '');
            } else {
              refresh();
            }
          }).catch(fail);
        }
      }, [api, dialog, directory, listing, refresh]);

      /**
       * The eight actions the listing offers on a right-click.
       *
       * Without an entry the menu speaks for the open directory, so creating,
       * opening a terminal, and copying the absolute path still make sense;
       * actions that need one target are disabled.
       */
      const menuEntry = menu?.entry ?? null;
      const menuTargetDir = menu?.targetDir ?? current;
      const menuItems = [
        { id: 'newFile', label: t('action.newFile'), run: () => openCreate(menuTargetDir, 'file') },
        { id: 'newFolder', label: t('action.newFolder'), run: () => openCreate(menuTargetDir, 'directory') },
        { id: 'openTerminal', label: t('action.openTerminalHere'), run: () => openTerminal(menuTargetDir) },
        { id: 'rename', label: t('action.rename'), disabled: menuEntry === null, run: () => openRename(menuEntry) },
        { id: 'properties', label: t('action.properties'), disabled: menuEntry === null, run: () => openProperties(menuEntry) },
        { id: 'delete', label: t('action.delete'), disabled: menuEntry === null, run: () => openDelete(menuEntry) },
        {
          id: 'copyRelative',
          label: t('action.copyRelative'),
          disabled: menuEntry === null,
          run: () => copyText(relativePath(current, menuEntry.path)),
        },
        {
          id: 'copyAbsolute',
          label: t('action.copyAbsolute'),
          run: () => copyText(menuEntry === null ? current : menuEntry.path),
        },
      ];
      const shownRows = searchResults !== null ? searchResults.entries : rows;

      const toolbar = h('div', {
        style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
      },
        h('input', {
          type: 'text',
          value: input,
          'aria-label': t('label.path'),
          'data-testid': 'host-file-explorer-path',
          placeholder: t('label.path'),
          onChange: (event) => setInput(event.target.value),
          onKeyDown: (event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            open(input);
          },
          style: {
            flex: '1 1 260px',
            minWidth: 0,
            padding: '6px 10px',
            font: 'inherit',
            color: 'var(--dsw-alias-label-primary)',
            background: 'var(--dsw-alias-bg-layer-2)',
            border: '1px solid var(--dsw-alias-border-l1)',
            borderRadius: 8,
          },
        }),
        h('button', { type: 'button', onClick: () => open(input), style: buttonStyle }, t('action.go')),
        h('button', {
          type: 'button',
          onClick: () => open(listing?.home ?? ''),
          style: buttonStyle,
        }, t('action.home')),
        h('button', {
          type: 'button',
          onClick: () => listing?.parent && open(listing.parent),
          disabled: !listing?.parent,
          style: buttonStyle,
        }, t('action.up')),
        h('button', { type: 'button', onClick: refresh, style: buttonStyle }, t('action.refresh')),
        h('button', {
          type: 'button',
          onClick: () => {
            setNewKind('directory');
            setNewName('');
            setCreateError('');
          },
          style: buttonStyle,
          className: 'hfe-btn',
        }, t('action.newFolder')),
        h('button', {
          type: 'button',
          onClick: () => {
            setNewKind('file');
            setNewName('');
            setCreateError('');
          },
          style: buttonStyle,
          className: 'hfe-btn',
        }, t('action.newFile')),
        newKind !== null
          ? h('input', {
            type: 'text',
            value: newName,
            'aria-label': t('label.newName'),
            placeholder: t('label.newName'),
            onChange: (event) => setNewName(event.target.value),
            onKeyDown: (event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              createEntry(newKind);
            },
            style: {
              flex: '0 1 200px',
              minWidth: 0,
              padding: '6px 10px',
              font: 'inherit',
              fontSize: 13,
              color: 'var(--dsw-alias-label-primary)',
              background: 'var(--dsw-alias-bg-layer-2)',
              border: '1px solid var(--dsw-alias-border-l1)',
              borderRadius: 8,
            },
          })
          : null,
        newKind !== null
          ? h('button', {
            type: 'button',
            onClick: () => createEntry(newKind),
            disabled: creating || newName.trim() === '',
            style: buttonStyle,
          }, t('action.create'))
          : null,
        newKind !== null
          ? h('button', {
            type: 'button',
            onClick: () => {
              setNewKind(null);
              setNewName('');
              setCreateError('');
            },
            style: buttonStyle,
          }, t('action.cancel'))
          : null,
        h('button', {
          type: 'button',
          onClick: () => {
            setSearchOpen((value) => !value);
            setSearchError('');
          },
          style: buttonStyle,
          className: 'hfe-btn',
        }, t('action.search')),
        h('button', {
          type: 'button',
          onClick: () => {
            const next = !gitOpen;
            setGitOpen(next);
            if (next && gitStatus === 'idle') loadGit();
          },
          style: buttonStyle,
          className: 'hfe-btn',
        }, t('action.sourceControl')),
        h('button', {
          type: 'button',
          onClick: toggleTerminal,
          'aria-pressed': terminalOpen,
          'data-testid': 'host-file-explorer-toggle-terminal',
          style: buttonStyle,
          className: 'hfe-btn',
        }, t('action.terminal')),
        h('input', {
          type: 'file',
          multiple: true,
          ref: fileInput,
          onChange: (event) => {
            upload(event.target.files);
            event.target.value = '';
          },
          style: { display: 'none' },
        }),
        h('button', {
          type: 'button',
          onClick: () => fileInput.current?.click(),
          disabled: uploading,
          style: buttonStyle,
        }, uploading ? t('state.uploading') : t('action.upload')),
        h('button', {
          type: 'button',
          onClick: () => exportListing('csv'),
          disabled: rows.length === 0,
          title: t('action.exportCsv'),
          style: buttonStyle,
          className: 'hfe-btn',
        }, t('action.exportCsv')),
        h('button', {
          type: 'button',
          onClick: () => exportListing('json'),
          disabled: rows.length === 0,
          title: t('action.exportJson'),
          style: buttonStyle,
          className: 'hfe-btn',
        }, t('action.exportJson')),
      );

      const quickPaths = useMemo(() => roots.map((path) => h('button', {
        key: path,
        type: 'button',
        onClick: () => open(path),
        title: path,
        style: {
          padding: '2px 8px',
          font: 'inherit',
          fontSize: 12,
          color: 'var(--dsw-alias-label-secondary)',
          background: 'transparent',
          border: '1px solid var(--dsw-alias-border-l1)',
          borderRadius: 999,
          cursor: 'pointer',
          maxWidth: 260,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        },
      }, path)), [roots, open]);

      /**
       * What the open directory holds, in numbers and in file types.
       *
       * The numbers come from the listing the Host already sent, so the panel
       * can show them without asking again; the bars show which file types
       * take up the space.
       */
      const insights = useMemo(() => {
        if (status !== 'ready' || rows.length === 0) return null;
        const summary = summarize(rows);
        const largest = summary.types[0]?.bytes ?? 0;
        const figures = [
          { label: t('summary.files'), value: String(summary.files) },
          { label: t('summary.folders'), value: String(summary.folders) },
          { label: t('summary.totalSize'), value: formatBytes(summary.bytes) },
        ];
        return h('div', {
          'data-testid': 'host-file-explorer-insights',
          style: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            alignItems: 'center',
            padding: '10px 12px',
            border: '1px solid var(--dsw-alias-border-l1)',
            borderRadius: 10,
            background: 'var(--dsw-alias-bg-layer-1)',
          },
        },
          h('div', {
            style: { display: 'flex', flexWrap: 'wrap', gap: 18 },
          }, figures.map((figure) => h('div', {
            key: figure.label,
            style: { display: 'flex', flexDirection: 'column', gap: 2 },
          },
            h('span', {
              style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)' },
            }, figure.label),
            h('span', {
              style: { fontSize: 16, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' },
            }, figure.value)))),
          summary.types.length > 0
            ? h('div', {
              style: { display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 260px', minWidth: 0 },
            },
              h('span', {
                style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)' },
              }, t('summary.types')),
              summary.types.map((type) => h('div', {
                key: type.label,
                style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 84px', gap: 8, alignItems: 'center' },
              },
                h('span', {
                  title: `${type.label} · ${type.count}`,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    minWidth: 0,
                    fontSize: 12,
                    color: 'var(--dsw-alias-label-secondary)',
                  },
                },
                  h('span', {
                    style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
                  }, type.label === '' ? t('summary.noExtension') : type.label),
                  h('span', {
                    className: 'hfe-bar-track',
                    style: { flex: '1 1 auto', minWidth: 24 },
                  }, h('span', {
                    className: 'hfe-bar-fill',
                    style: {
                      display: 'block',
                      width: `${largest > 0 ? Math.round((type.bytes / largest) * 100) : 0}%`,
                    },
                  }))),
                h('span', {
                  style: { fontSize: 12, textAlign: 'right', color: 'var(--dsw-alias-label-secondary)' },
                }, formatBytes(type.bytes)))))
            : null,
        );
      }, [rows, status, t]);

      /**
       * The row that asks for a name to search for.
       */
      const searchBar = h('div', {
        'data-testid': 'host-file-explorer-search',
        style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
      },
        h('input', {
          type: 'text',
          value: searchQuery,
          'aria-label': t('label.searchQuery'),
          placeholder: t('label.searchQuery'),
          onChange: (event) => setSearchQuery(event.target.value),
          onKeyDown: (event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            runSearch();
          },
          style: {
            flex: '0 1 260px',
            minWidth: 0,
            padding: '6px 10px',
            font: 'inherit',
            fontSize: 13,
            color: 'var(--dsw-alias-label-primary)',
            background: 'var(--dsw-alias-bg-layer-2)',
            border: '1px solid var(--dsw-alias-border-l1)',
            borderRadius: 8,
          },
        }),
        h('button', {
          type: 'button',
          onClick: runSearch,
          disabled: searching || searchQuery.trim() === '',
          style: buttonStyle,
          className: 'hfe-btn',
        }, searching ? t('state.searching') : t('action.search')),
        h('button', {
          type: 'button',
          onClick: () => {
            setSearchOpen(false);
            setSearchQuery('');
            setSearchResults(null);
            setSearchError('');
          },
          style: buttonStyle,
        }, t('action.close')),
      );

      /**
       * What the repository of the open directory holds.
       */
      const gitPanel = h('div', {
        'data-testid': 'host-file-explorer-git',
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          padding: '10px 12px',
          border: '1px solid var(--dsw-alias-border-l1)',
          borderRadius: 10,
          background: 'var(--dsw-alias-bg-layer-1)',
        },
      },
        h('div', {
          style: { display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
        },
          h('span', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
          }, `${t('label.gitRepository')}: ${gitInfo?.root ?? current}`),
          h('span', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
          }, `${t('label.gitBranch')}: ${gitInfo?.branch ?? ''}`),
          h('button', {
            type: 'button',
            onClick: loadGit,
            style: { ...buttonStyle, padding: '3px 10px', fontSize: 12 },
            className: 'hfe-btn',
          }, t('action.refresh')),
          h('button', {
            type: 'button',
            onClick: () => setGitOpen(false),
            style: { ...buttonStyle, padding: '3px 10px', fontSize: 12 },
          }, t('action.close'))),
        gitStatus === 'loading'
          ? h('div', { style: noteStyle }, t('state.gitLoading'))
          : null,
        gitStatus === 'error'
          ? h('div', { style: { ...noteStyle, color: 'var(--dsw-alias-state-error-primary)' } }, gitError)
          : null,
        gitStatus === 'ready' && gitInfo !== null && gitInfo.changes.length === 0
          ? h('div', { style: noteStyle }, t('label.gitClean'))
          : null,
        gitStatus === 'ready' && gitInfo !== null && gitInfo.changes.length > 0
          ? h('div', {
            style: { display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 160, overflow: 'auto' },
          }, gitInfo.changes.map((change) => h('div', {
            key: `${change.status}:${change.path}`,
            style: { fontSize: 12, color: 'var(--dsw-alias-label-primary)', wordBreak: 'break-all' },
          }, `${change.status} ${change.path}`)))
          : null,
      );

      /**
       * The terminal tab: one command line, and what the commands answered.
       */
      const terminalPanel = h('div', {
        'data-testid': 'host-file-explorer-terminal',
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          flex: '1 1 auto',
          minHeight: 0,
          padding: 12,
        },
      },
        h('div', {
          style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
        },
          h('span', {
            style: { fontSize: 12, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' },
          }, t('label.command')),
          h('span', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
          }, t('label.commandHint')),
          h('code', {
            title: terminalDir,
            style: {
              minWidth: 0,
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              padding: '2px 8px',
              fontSize: 12,
              color: 'var(--dsw-alias-label-secondary)',
              background: 'var(--dsw-alias-bg-layer-2)',
              borderRadius: 6,
            },
          }, terminalDir)),
        h('div', {
          'data-testid': 'host-file-explorer-terminal-output',
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            flex: '1 1 auto',
            minHeight: 120,
            padding: '10px 12px',
            overflow: 'auto',
            border: '1px solid var(--dsw-alias-border-l1)',
            borderRadius: 10,
            background: 'var(--dsw-alias-bg-layer-1)',
          },
        },
          commandOutput.length === 0
            ? h('div', { style: noteStyle }, t('label.commandHint'))
            : null,
          commandOutput.map((item, index) => h('div', {
            key: `${index}:${item.command}`,
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              padding: '6px 8px',
              borderRadius: 6,
              background: 'var(--dsw-alias-bg-layer-2)',
            },
          },
            h('span', {
              style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
            }, `$ ${item.command}`),
            item.stdout !== ''
              ? h('pre', {
                style: {
                  margin: 0,
                  fontSize: 12,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  color: 'var(--dsw-alias-label-primary)',
                },
              }, item.stdout)
              : null,
            item.stderr !== ''
              ? h('pre', {
                style: {
                  margin: 0,
                  fontSize: 12,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  color: 'var(--dsw-alias-state-error-primary)',
                },
              }, item.stderr)
              : null,
            h('span', {
              style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)' },
            }, `exit ${item.code}`)))),
        h('div', {
          style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
        },
          h('span', {
            'aria-hidden': true,
            style: {
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13,
              color: 'var(--dsw-alias-brand-primary)',
            },
          }, '>'),
          h('input', {
            type: 'text',
            value: command,
            ref: terminalInput,
            'aria-label': t('label.command'),
            placeholder: t('label.command'),
            onChange: (event) => setCommand(event.target.value),
            onKeyDown: (event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              runCommand();
            },
            style: {
              flex: '1 1 260px',
              minWidth: 0,
              padding: '6px 10px',
              font: 'inherit',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: 13,
              color: 'var(--dsw-alias-label-primary)',
              background: 'var(--dsw-alias-bg-layer-2)',
              border: '1px solid var(--dsw-alias-border-l1)',
              borderRadius: 8,
            },
          }),
          h('button', {
            type: 'button',
            onClick: runCommand,
            disabled: commandRunning || command.trim() === '',
            style: buttonStyle,
            className: 'hfe-btn',
          }, commandRunning ? t('state.commandRunning') : t('action.terminal'))),
        commandRunning
          ? h('div', { style: noteStyle }, t('state.commandRunning'))
          : null,
      );

      const header = h('header', {
        style: { display: 'flex', flexDirection: 'column', gap: 10, padding: '16px 20px 12px' },
      },
        h('h1', {
          style: { margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' },
        }, t('page.title')),
        h('p', {
          style: { margin: 0, fontSize: 13, color: 'var(--dsw-alias-label-secondary)' },
        }, t('page.intro')),
        toolbar,
        searchOpen ? searchBar : null,
        gitOpen ? gitPanel : null,
        quickPaths.length > 0 ? h('div', {
          style: { display: 'flex', flexWrap: 'wrap', gap: 6 },
        }, quickPaths) : null,
        insights,
      );

      const listBody = h('div', {
        style: { display: 'flex', flexDirection: 'column', gap: 2, overflow: 'auto' },
      },
        status === 'loading'
          ? h('div', { style: noteStyle }, t('state.loading'))
          : null,
        status === 'error'
          ? h('div', { style: { ...noteStyle, color: 'var(--dsw-alias-state-error-primary)' } },
            `${t('error.title')} ${error}`)
          : null,
        status === 'ready' && rows.length === 0 && searchResults === null
          ? h('div', { style: noteStyle }, t('state.empty'))
          : null,
        searchResults !== null
          ? h('div', {
            style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
          },
            h('span', {
              style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
            }, t('label.searchResults', { count: String(searchResults.entries.length) })),
            h('button', {
              type: 'button',
              onClick: () => {
                setSearchResults(null);
                setSearchError('');
              },
              style: { ...buttonStyle, padding: '3px 10px', fontSize: 12 },
              className: 'hfe-btn',
            }, t('label.searchBack')))
          : null,
        searchError !== ''
          ? h('div', { style: { ...noteStyle, color: 'var(--dsw-alias-state-error-primary)' } }, searchError)
          : null,
        searchResults !== null && searchResults.entries.length === 0
          ? h('div', { style: noteStyle }, t('label.searchEmpty'))
          : null,
        shownRows.map((entry) => h('div', {
          key: entry.path,
          className: 'hfe-row',
          'data-testid': 'host-file-explorer-row',
          'data-entry-path': entry.path,
          'data-entry-kind': entry.kind,
          onContextMenu: (event) => openMenu(event, entry),
          style: {
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 90px 160px 84px',
            gap: 12,
            alignItems: 'center',
            padding: '6px 8px',
            font: 'inherit',
            fontSize: 13,
            textAlign: 'left',
            color: 'var(--dsw-alias-label-primary)',
            background: selected?.path === entry.path
              ? 'var(--dsw-alias-bg-layer-2)'
              : 'transparent',
            border: '1px solid transparent',
            borderRadius: 6,
          },
        },
          h('button', {
            type: 'button',
            onClick: () => (entry.kind === 'directory' ? open(entry.path) : toggleSelect(entry)),
            'data-testid': 'host-file-explorer-row-name',
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              minWidth: 0,
              overflow: 'hidden',
              padding: 0,
              font: 'inherit',
              fontSize: 13,
              textAlign: 'left',
              color: entry.hidden ? 'var(--dsw-alias-label-secondary)' : 'var(--dsw-alias-label-primary)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            },
          },
            h('span', {
              'aria-hidden': true,
              style: { flex: 'none', width: 14, color: entry.kind === 'directory'
                ? 'var(--dsw-alias-brand-primary)'
                : 'var(--dsw-alias-label-secondary)' },
            }, entry.kind === 'directory' ? '📁' : entry.kind === 'file' ? '📄' : '•'),
            h('span', {
              style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
            }, entry.name)),
          h('span', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', textAlign: 'right' },
          }, entry.kind === 'file' ? formatBytes(entry.size) : ''),
          h('span', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
          }, formatTime(entry.modified)),
          entry.kind === 'file'
            ? h('button', {
              type: 'button',
              onClick: () => download(entry),
              disabled: tooLarge(entry),
              title: tooLarge(entry) ? t('label.tooLarge') : entry.name,
              style: {
                padding: '3px 10px',
                font: 'inherit',
                fontSize: 12,
                color: 'var(--dsw-alias-label-primary)',
                background: 'var(--dsw-alias-bg-layer-2)',
                border: '1px solid var(--dsw-alias-border-l1)',
                borderRadius: 8,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              },
              className: 'hfe-btn',
            }, t('action.download'))
            : h('span', {})),
        ),
        listing?.truncated
          ? h('div', { style: noteStyle }, t('state.truncated'))
          : null,
        searchResults?.truncated
          ? h('div', { style: noteStyle }, t('state.truncated'))
          : null,
      );

      const previewPane = h('div', {
        style: {
          flex: '1 1 320px',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          padding: 16,
          borderLeft: narrow ? 'none' : '1px solid var(--dsw-alias-border-l1)',
          borderTop: narrow ? '1px solid var(--dsw-alias-border-l1)' : 'none',
          background: 'var(--dsw-alias-bg-layer-1)',
          overflow: 'auto',
        },
      },
        h('div', {
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
        },
          h('h2', {
            style: { margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' },
          }, t('label.preview')),
          h('div', {
            style: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
          },
            h('button', {
              type: 'button',
              onClick: toggleWrap,
              'aria-pressed': wrap,
              className: 'hfe-btn',
              style: {
                ...buttonStyle,
                padding: '3px 10px',
                fontSize: 12,
                color: wrap ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)',
              },
            }, t('action.wrap')),
            h('button', {
              type: 'button',
              onClick: closePreview,
              'data-testid': 'host-file-explorer-close-preview',
              className: 'hfe-btn',
              style: { ...buttonStyle, padding: '3px 10px', fontSize: 12 },
            }, t('action.close')))),
        selected === null
          ? h('div', { style: noteStyle }, t('label.noPreview'))
          : h('div', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', wordBreak: 'break-all' },
          }, selected.path),
        inspected !== null
          ? h('div', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
          }, `${t('label.detectedType')}: ${inspected.mime ?? inspected.kind}`)
          : null,
        selected !== null && selected.kind === 'file' && tooLarge(selected)
          ? h('div', {
            style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
          },
            h('span', { style: { ...noteStyle, padding: 0 } }, `${t('label.tooLarge')} (${formatBytes(maxBytes)})`))
          : null,
        previewStatus === 'loading'
          ? h('div', { style: noteStyle }, t('state.loading'))
          : null,
        previewStatus === 'error'
          ? h('div', { style: { ...noteStyle, color: 'var(--dsw-alias-state-error-primary)' } }, error)
          : null,
        previewStatus === 'image'
          ? h('div', {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              alignItems: 'flex-start',
            },
          },
            h('img', {
              src: fileUrl(selected?.path ?? '') ?? '',
              alt: selected?.name ?? '',
              onError: () => setImageFailed(true),
              style: {
                maxWidth: '100%',
                maxHeight: 360,
                objectFit: 'contain',
                borderRadius: 8,
                border: '1px solid var(--dsw-alias-border-l1)',
                background: 'var(--dsw-alias-bg-layer-2)',
              },
            }),
            imageFailed
              ? h('div', { style: { ...noteStyle, color: 'var(--dsw-alias-state-error-primary)' } }, t('label.imageFailed'))
              : null)
          : null,
        previewStatus === 'image-unserved'
          ? h('div', { style: noteStyle }, t('label.imageUnserved'))
          : null,
        previewStatus === 'binary' || preview?.binary
          ? h('div', { style: noteStyle }, t('label.binary'))
          : null,
        preview?.truncated
          ? h('div', { style: noteStyle }, t('label.truncated'))
          : null,
        preview && !preview.binary
          ? h('pre', {
            'data-testid': 'host-file-explorer-preview',
            'data-wrap': wrap ? 'on' : 'off',
            style: {
              margin: 0,
              padding: 12,
              fontSize: 12,
              lineHeight: 1.5,
              whiteSpace: wrap ? 'pre-wrap' : 'pre',
              overflowX: wrap ? 'hidden' : 'auto',
              wordBreak: wrap ? 'break-word' : 'normal',
              color: 'var(--dsw-alias-label-primary)',
              background: 'var(--dsw-alias-bg-layer-2)',
              border: '1px solid var(--dsw-alias-border-l1)',
              borderRadius: 8,
            },
          }, preview.text)
          : null,
      );

      /**
       * The tab bar under the header: the listing, and the terminal once it
       * has been asked for. The toolbar's terminal button adds and removes
       * the terminal tab, and the tab's own close mark does the same.
       */
      const tabStyle = (active) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '8px 14px',
        font: 'inherit',
        fontSize: 13,
        fontWeight: active ? 600 : 400,
        color: active ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-label-secondary)',
        background: 'transparent',
        border: 'none',
        borderBottom: active ? '2px solid var(--dsw-alias-brand-primary)' : '2px solid transparent',
        cursor: 'pointer',
      });
      const tabButton = (id, label, close) => h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': shownTab === id,
        'data-testid': `host-file-explorer-tab-${id}`,
        className: 'hfe-tab',
        onClick: () => {
          setActiveTab(id);
          setMenu(null);
        },
        style: tabStyle(shownTab === id),
      },
        label,
        close !== undefined
          ? h('span', {
            role: 'button',
            tabIndex: 0,
            'aria-label': t('action.close'),
            'data-testid': 'host-file-explorer-close-terminal',
            onClick: (event) => {
              event.stopPropagation();
              close();
            },
            onKeyDown: (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              event.stopPropagation();
              close();
            },
            style: {
              padding: '0 2px',
              font: 'inherit',
              fontSize: 14,
              lineHeight: 1,
              color: 'var(--dsw-alias-label-secondary)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            },
          }, '×')
          : null);
      const tabBar = h('div', {
        role: 'tablist',
        'data-testid': 'host-file-explorer-tabs',
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          padding: '0 12px',
          borderBottom: '1px solid var(--dsw-alias-border-l1)',
          flex: '0 0 auto',
        },
      },
        tabButton('list', t('tab.list')),
        terminalOpen ? tabButton('terminal', t('action.terminal'), closeTerminal) : null);

      /**
       * The right-click menu: creating beside a target, running a terminal
       * there, and the actions that need one entry to act on.
       */
      const contextMenu = menu === null ? null : h('div', {
        role: 'menu',
        'data-testid': 'host-file-explorer-context-menu',
        onMouseDown: (event) => event.stopPropagation(),
        onContextMenu: (event) => event.preventDefault(),
        style: {
          position: 'fixed',
          left: menu.x,
          top: menu.y,
          zIndex: 40,
          minWidth: 208,
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
          padding: 4,
          border: '1px solid var(--dsw-alias-border-l1)',
          borderRadius: 10,
          background: 'var(--dsw-alias-bg-layer-2)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, .28)',
        },
      }, menuItems.map((item) => h('button', {
        key: item.id,
        type: 'button',
        role: 'menuitem',
        disabled: item.disabled === true,
        'data-testid': `host-file-explorer-menu-${item.id}`,
        className: 'hfe-menu-item',
        onClick: () => {
          setMenu(null);
          item.run();
        },
        style: {
          padding: '7px 10px',
          font: 'inherit',
          fontSize: 13,
          textAlign: 'left',
          color: 'var(--dsw-alias-label-primary)',
          background: 'transparent',
          border: 'none',
          borderRadius: 6,
          cursor: item.disabled === true ? 'default' : 'pointer',
          whiteSpace: 'nowrap',
        },
      }, item.label)));

      /**
       * The small dialog behind create, rename, delete, and properties.
       */
      const dialogNode = dialog === null ? null : (() => {
        const title = dialog.kind === 'create'
          ? (dialog.itemKind === 'directory' ? t('action.newFolder') : t('action.newFile'))
          : dialog.kind === 'rename'
            ? t('action.rename')
            : dialog.kind === 'delete'
              ? t('label.deleteTitle', { name: dialog.target.name })
              : t('label.propertiesTitle');
        const confirmLabel = dialog.kind === 'create'
          ? t('action.create')
          : dialog.kind === 'rename' ? t('action.rename') : t('action.delete');
        const confirmStyle = dialog.kind === 'delete'
          ? {
            ...buttonStyle,
            color: '#fff',
            background: 'var(--dsw-alias-state-error-primary)',
            borderColor: 'var(--dsw-alias-state-error-primary)',
          }
          : {
            ...buttonStyle,
            color: '#fff',
            background: 'var(--dsw-alias-brand-primary)',
            borderColor: 'var(--dsw-alias-brand-primary)',
          };
        const form = dialog.kind === 'properties'
          ? (dialog.status === 'loading'
            ? h('div', { style: noteStyle }, t('state.loading'))
            : dialog.status === 'error'
              ? h('div', { style: { ...noteStyle, color: 'var(--dsw-alias-state-error-primary)' } }, dialog.error)
              : h('div', {
                style: {
                  display: 'grid',
                  gridTemplateColumns: 'auto minmax(0, 1fr)',
                  gap: '6px 14px',
                  fontSize: 13,
                  alignItems: 'baseline',
                },
              }, [
                [t('label.name'), dialog.target.name],
                [t('label.path'), dialog.info?.path ?? dialog.target.path],
                [t('label.kind'), dialog.info?.kind === 'directory' ? t('label.kindFolder') : t('label.kindFile')],
                [t('label.size'), formatBytes(dialog.info?.size)],
                [t('label.modified'), formatTime(dialog.info?.modified)],
                [t('label.relativePath'), relativePath(current, dialog.target.path)],
                ...(dialog.info?.mime !== undefined ? [[t('label.detectedType'), dialog.info.mime]] : []),
              ].map(([label, value]) => h(React.Fragment, { key: label },
                h('span', { style: { color: 'var(--dsw-alias-label-secondary)' } }, label),
                h('span', { style: { wordBreak: 'break-all' } }, value === '' ? '—' : value)))))
          : dialog.kind === 'delete'
            ? h('p', { style: { margin: 0, fontSize: 13, color: 'var(--dsw-alias-label-secondary)' } }, t('label.deleteHint'))
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
              h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } },
                dialog.kind === 'create'
                  ? t('label.newName')
                  : t('label.renameHint', { name: dialog.target.name })),
              h('input', {
                type: 'text',
                value: dialog.value,
                autoFocus: true,
                'data-testid': 'host-file-explorer-dialog-input',
                'aria-label': dialog.kind === 'create' ? t('label.newName') : t('label.renameHint', { name: dialog.target.name }),
                onChange: (event) => setDialog((state) => state === null ? null : { ...state, value: event.target.value }),
                onKeyDown: (event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  submitDialog();
                },
                style: {
                  padding: '6px 10px',
                  font: 'inherit',
                  fontSize: 13,
                  color: 'var(--dsw-alias-label-primary)',
                  background: 'var(--dsw-alias-bg-layer-1)',
                  border: '1px solid var(--dsw-alias-border-l1)',
                  borderRadius: 8,
                },
              }));
        return h('div', {
          'data-testid': 'host-file-explorer-dialog',
          onMouseDown: (event) => {
            if (event.target !== event.currentTarget || dialog.busy === true) return;
            setDialog(null);
          },
          style: {
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            background: 'rgba(0, 0, 0, .32)',
          },
        },
          h('div', {
            role: 'dialog',
            'aria-modal': 'true',
            onMouseDown: (event) => event.stopPropagation(),
            style: {
              width: 'min(94vw, 480px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              padding: 18,
              border: '1px solid var(--dsw-alias-border-l1)',
              borderRadius: 12,
              background: 'var(--dsw-alias-bg-layer-2)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, .36)',
            },
          },
            h('div', {
              style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
            },
              h('h2', {
                style: { margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--dsw-alias-label-primary)', wordBreak: 'break-all' },
              }, title),
              h('button', {
                type: 'button',
                onClick: () => setDialog(null),
                disabled: dialog.busy === true,
                style: { ...buttonStyle, padding: '2px 8px', fontSize: 12 },
              }, t('action.close'))),
            dialog.error !== '' && dialog.kind !== 'properties'
              ? h('div', { style: { fontSize: 12, color: 'var(--dsw-alias-state-error-primary)' } }, dialog.error)
              : null,
            form,
            h('div', {
              style: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
            },
              h('button', {
                type: 'button',
                onClick: () => setDialog(null),
                disabled: dialog.busy === true,
                style: buttonStyle,
              }, dialog.kind === 'properties' ? t('action.close') : t('action.cancel')),
              dialog.kind === 'properties'
                ? null
                : h('button', {
                  type: 'button',
                  onClick: submitDialog,
                  disabled: dialog.busy === true
                    || ((dialog.kind === 'create' || dialog.kind === 'rename') && String(dialog.value).trim() === ''),
                  'data-testid': 'host-file-explorer-dialog-confirm',
                  style: confirmStyle,
                }, confirmLabel))));
      })();

      return h('section', {
        'aria-label': t('page.title'),
        'data-testid': 'host-file-explorer-page',
        'data-narrow': narrow ? 'true' : 'false',
        ref: rootRef,
        onDragEnter,
        onDragOver,
        onDragLeave,
        onDrop,
        onPaste,
        style: {
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minHeight: 0,
          color: 'var(--dsw-alias-label-primary)',
          background: 'var(--dsw-alias-bg-base)',
        },
      },
        header,
        h('div', {
          style: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            padding: '0 20px 12px',
          },
        },
          createError !== ''
            ? h('span', {
              style: { fontSize: 12, color: 'var(--dsw-alias-state-error-primary)' },
            }, createError)
            : null,
          h('span', {
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
          }, t('label.uploadHint')),
        uploadNote
          ? h('span', {
            style: {
              fontSize: 12,
              color: uploadFailed ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-secondary)',
            },
          }, uploadNote)
          : null,
        uploadProgress !== null
          ? h('span', {
            'data-testid': 'host-file-explorer-upload-progress',
            style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
          }, t('label.uploadingProgress', { done: uploadProgress.done, total: uploadProgress.total }))
          : null),
        h('div', {
          'data-testid': 'host-file-explorer-tab-region',
          style: {
            display: 'flex',
            flexDirection: 'column',
            flex: '1 1 auto',
            minHeight: 0,
            borderTop: '1px solid var(--dsw-alias-border-l1)',
          },
        },
          tabBar,
          shownTab === 'terminal'
            ? terminalPanel
            : h('div', {
              'data-testid': 'host-file-explorer-list-panel',
              style: {
                display: 'flex',
                flexWrap: narrow ? 'wrap' : 'nowrap',
                flex: '1 1 auto',
                minHeight: 0,
              },
            },
              h('div', {
                'data-testid': 'host-file-explorer-list',
                onContextMenu: (event) => openMenu(event, null),
                style: { flex: '1 1 380px', minWidth: 0, padding: 12, overflow: 'auto' },
              }, listBody),
              selected !== null && selected.kind === 'file' ? previewPane : null)),
        h('footer', {
          style: {
            padding: '8px 20px',
            fontSize: 12,
            color: 'var(--dsw-alias-label-secondary)',
            borderTop: '1px solid var(--dsw-alias-border-l1)',
            wordBreak: 'break-all',
          },
        }, current),
        dragging
          ? h('div', {
            className: 'hfe-drop',
            'data-testid': 'host-file-explorer-drop',
          },
            h('div', { className: 'hfe-drop-box' },
              h('div', { style: { fontWeight: 600 } }, t('label.dropTitle')),
              h('div', { style: { color: 'var(--dsw-alias-label-secondary)', marginTop: 4 } }, t('label.dropHint'))))
          : null,
        contextMenu,
        dialogNode,
        toast !== ''
          ? h('div', {
            role: 'status',
            'data-testid': 'host-file-explorer-toast',
            style: {
              position: 'fixed',
              left: '50%',
              bottom: 28,
              zIndex: 60,
              transform: 'translateX(-50%)',
              maxWidth: 'min(92vw, 420px)',
              padding: '8px 14px',
              fontSize: 13,
              color: 'var(--dsw-alias-label-primary)',
              background: 'var(--dsw-alias-bg-layer-3)',
              border: '1px solid var(--dsw-alias-border-l1)',
              borderRadius: 999,
              boxShadow: '0 8px 24px rgba(0, 0, 0, .24)',
            },
          }, toast)
          : null,
      );
    }

    /** The shared look of the page's plain buttons. */
    const buttonStyle = {
      padding: '6px 12px',
      font: 'inherit',
      fontSize: 13,
      color: 'var(--dsw-alias-label-primary)',
      background: 'var(--dsw-alias-bg-layer-2)',
      border: '1px solid var(--dsw-alias-border-l1)',
      borderRadius: 8,
      cursor: 'pointer',
    };

    /** The shared look of the page's inline notes. */
    const noteStyle = {
      padding: '8px 4px',
      fontSize: 13,
      color: 'var(--dsw-alias-label-secondary)',
    };

    /** The Client services this half contributes through. */
    const inject = ['slots', 'locale', 'remote', 'sessions', 'layout'];

    /**
     * Register the sidebar entry, the panel it opens, and the Remote namespace
     * the page reads the host through.
     *
     * @param ctx - the browser services used by these contributions.
     */
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'host-file-explorer: dictionaries');

      /**
       * Offer the panel's own languages to the Harness's language list.
       *
       * A language another plugin already offered is left alone: the
       * dictionary still applies to the panel, and the catalog keeps one entry
       * per language. The disposer removes only the languages this panel
       * added.
       */
      ctx.effect(() => {
        const release = [];
        for (const language of LANGUAGES) {
          try {
            release.push(ctx.locale.addLanguage(language));
          } catch {
            // the language is already in the catalog
          }
        }
        return () => {
          for (const dispose of release) dispose();
        };
      }, 'host-file-explorer: languages');

      const t = ctx.locale.bind(NS);

      let release = null;
      let disposed = false;
      const ready = ctx.remote.$mount(REMOTE).then((dispose) => {
        if (disposed) dispose();
        else release = dispose;
      });

      const call = async (method, args) => {
        await ready;
        if (disposed) throw new Error('the host file service is not available');
        const namespace = ctx.get(NAMESPACE_KEY);
        if (namespace === undefined) throw new Error('the host file service is not available');
        const result = await namespace[method](...args);
        if (result?.ok !== true) throw new Error(result?.error?.message ?? 'the host file service failed');
        return result.value;
      };

      const api = {
        roots: () => call('roots', []),
        list: (path) => call('list', [path]),
        stat: (path) => call('stat', [path]),
        read: (path) => call('read', [path]),
        inspect: (path) => call('inspect', [path]),
        mkdir: (path, name) => call('mkdir', [path, name]),
        mkdirp: (path, relative) => call('mkdirp', [path, relative]),
        createFile: (path, name) => call('createFile', [path, name]),
        rename: (path, name) => call('rename', [path, name]),
        deleteEntry: (path) => call('deleteEntry', [path]),
        upload: (path, name, data) => call('upload', [path, name, data]),
        search: (path, query) => call('search', [path, query]),
        git: (path) => call('git', [path]),
        exec: (path, command) => call('exec', [path, command]),
        limits: () => call('limits', []),
      };

      ctx.effect(() => () => {
        disposed = true;
        release?.();
        release = null;
      }, 'host-file-explorer: remote namespace');

      /**
       * Take the right panel away for the whole app, for as long as the
       * plugin is loaded.
       *
       * The file browser carries what the panel used to carry, so the shell's
       * right bar stays closed and a column a plugin put beside the shell's
       * own stays hidden whether the file page is open or not.
       */
      ctx.effect(() => {
        const restore = removeTheRightPanel();
        ctx.layout?.closeRightbar();
        return () => {
          restore();
          ctx.layout?.openRightbar(true, false);
        };
      }, 'host-file-explorer: right panel');

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 30,
        locale: NS,
        label: () => t('panel'),
      }, FileExplorerIcon));

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({
          api,
          sessions: ctx.sessions,
        }),
      }, FileExplorerPage));
    }

    return { inject, apply };
  },
});
