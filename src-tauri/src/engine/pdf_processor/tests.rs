use super::compress::compress_doc_internal;
use super::*;
use lopdf::{dictionary, Document, Object, Stream};
use std::io::Cursor;
use std::path::PathBuf;

const SAMPLE_PDF_BYTES: &[u8] = b"%PDF-1.5
1 0 obj<</Type/Pages/Kids[5 0 R]/Count 1/Resources 3 0 R/MediaBox[0 0 595 842]>>endobj
2 0 obj<</Type/Font/Subtype/Type1/BaseFont/Courier>>endobj
3 0 obj<</Font<</F1 2 0 R>>>>endobj
4 0 obj<</Length 45>>stream
BT
/F1 48 Tf
100 600 Td
(Hello World!) Tj
ET
endstream endobj
5 0 obj<</Type/Page/Parent 1 0 R/Contents[4 0 R]>>endobj
6 0 obj<</Type/Catalog/Pages 1 0 R>>endobj
xref
0 7
0000000000 65535 f 
0000000009 00000 n 
0000000096 00000 n 
0000000155 00000 n 
0000000191 00000 n 
0000000281 00000 n 
0000000338 00000 n 
trailer
<</Root 6 0 R/Size 7>>
startxref
381
%%EOF
";

struct TempFileCleaner(std::path::PathBuf);
impl Drop for TempFileCleaner {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.0);
    }
}

fn create_temp_sample_pdf() -> (std::path::PathBuf, TempFileCleaner) {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let temp_path = std::env::temp_dir().join(format!("filemint_test_sample_{}.pdf", unique_id));
    std::fs::write(&temp_path, SAMPLE_PDF_BYTES).expect("Failed to write temp test PDF");
    (temp_path.clone(), TempFileCleaner(temp_path))
}

#[test]
fn test_extract_page_one() {
    let mut doc = Document::load_mem(SAMPLE_PDF_BYTES).expect("Failed to parse sample PDF");
    // Duplicate the page to make it a 2-page document
    let pages = doc.get_pages();
    let page1_id = *pages.get(&1).unwrap();
    let catalog_id = doc.trailer.get(b"Root").unwrap().as_reference().unwrap();
    let catalog = doc.get_object(catalog_id).unwrap().as_dict().unwrap();
    let pages_id = catalog.get(b"Pages").unwrap().as_reference().unwrap();

    let page2_id = doc.add_object(doc.get_object(page1_id).unwrap().clone());
    let pages_obj = doc.get_object_mut(pages_id).unwrap().as_dict_mut().unwrap();
    let mut kids = pages_obj.get(b"Kids").unwrap().as_array().unwrap().clone();
    kids.push(Object::Reference(page2_id));
    pages_obj.set("Kids", Object::Array(kids));
    pages_obj.set("Count", Object::Integer(2));

    assert_eq!(doc.get_pages().len(), 2);

    // Now test page extraction logic:
    let page_count = doc.get_pages().len() as u32;
    if page_count > 1 {
        let to_delete: Vec<u32> = (2..=page_count).collect();
        doc.delete_pages(&to_delete);
        doc.prune_objects();
    }
    assert_eq!(doc.get_pages().len(), 1);

    let mut out = Vec::new();
    doc.save_to(&mut out).unwrap();
    let doc2 = Document::load_mem(&out).unwrap();
    assert_eq!(doc2.get_pages().len(), 1);
}

#[test]
fn test_generate_pdf_preview() {
    let (temp_path, _cleaner) = create_temp_sample_pdf();
    let opts = PdfCompressionOptions::default();
    let preview = generate_pdf_preview(&temp_path, &opts).unwrap();
    assert_eq!(preview.total_pages, 1);
    assert!(!preview.original_page_pdf_base64.is_empty());
    assert!(!preview.compressed_page_pdf_base64.is_empty());
    assert!(preview.estimated_bytes > 0);
}

#[test]
fn test_merge_pdfs() {
    let (temp1, _cleaner1) = create_temp_sample_pdf();
    let (temp2, _cleaner2) = create_temp_sample_pdf();

    let out_path = std::env::temp_dir().join(format!(
        "filemint_test_merge_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    let _cleaner_out = TempFileCleaner(out_path.clone());

    let result = merge_pdfs(&[temp1, temp2], &out_path).unwrap();
    assert_eq!(result.pages_count, 2);
    assert!(result.compressed_bytes > 0);
    assert!(out_path.exists());

    let merged_doc = Document::load(&out_path).unwrap();
    assert_eq!(merged_doc.get_pages().len(), 2);
}

#[test]
fn test_extract_pdf_pages_function() {
    let (temp1, _cleaner1) = create_temp_sample_pdf();
    let (temp2, _cleaner2) = create_temp_sample_pdf();

    let merged_path = std::env::temp_dir().join(format!(
        "filemint_test_merged_for_extract_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    let _cleaner_merged = TempFileCleaner(merged_path.clone());
    let _ = merge_pdfs(&[temp1, temp2], &merged_path).unwrap();

    let extract_out = std::env::temp_dir().join(format!(
        "filemint_test_extracted_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    let _cleaner_extract = TempFileCleaner(extract_out.clone());

    // Extract page 2 only
    let res = extract_pdf_pages(&merged_path, &[2], &extract_out).unwrap();
    assert_eq!(res.pages_count, 1);
    let extracted_doc = Document::load(&extract_out).unwrap();
    assert_eq!(extracted_doc.get_pages().len(), 1);
}

#[test]
fn test_split_pdf_all() {
    let (temp1, _cleaner1) = create_temp_sample_pdf();
    let (temp2, _cleaner2) = create_temp_sample_pdf();

    let merged_path = std::env::temp_dir().join(format!(
        "filemint_test_merged_for_split_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    let _cleaner_merged = TempFileCleaner(merged_path.clone());
    let _ = merge_pdfs(&[temp1, temp2], &merged_path).unwrap();

    let split_dir = std::env::temp_dir().join(format!(
        "filemint_test_split_dir_{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    let files = split_pdf_all(&merged_path, &split_dir, "document").unwrap();
    assert_eq!(files.len(), 2);
    for f in &files {
        assert!(f.exists());
        let doc = Document::load(f).unwrap();
        assert_eq!(doc.get_pages().len(), 1);
        let _ = std::fs::remove_file(f);
    }
    let _ = std::fs::remove_dir(&split_dir);
}

#[test]
fn test_parse_page_ranges() {
    assert_eq!(parse_page_ranges("1-3, 5", 10), vec![1, 2, 3, 5]);
    assert_eq!(parse_page_ranges("pairs", 6), vec![2, 4, 6]);
    assert_eq!(parse_page_ranges("impairs", 6), vec![1, 3, 5]);
    assert_eq!(parse_page_ranges("2-fin", 5), vec![2, 3, 4, 5]);
    assert_eq!(parse_page_ranges("100", 5), Vec::<u32>::new());
}

#[test]
fn test_get_pdf_info() {
    let (temp_path, _cleaner) = create_temp_sample_pdf();
    let info = get_pdf_info(&temp_path).unwrap();
    assert_eq!(info.total_pages, 1);
    assert!(info.file_size_bytes > 0);
}

#[test]
fn test_compress_pdf_with_dct_images() {
    let img = image::RgbImage::from_fn(300, 300, |x, y| {
        image::Rgb([(x % 256) as u8, (y % 256) as u8, 128])
    });
    let mut jpeg_data = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_data, 95)
        .encode_image(&img)
        .unwrap();

    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let page_id = doc.new_object_id();
    let content_id = doc.new_object_id();
    let image_id = doc.new_object_id();

    let mut image_dict = lopdf::Dictionary::new();
    image_dict.set("Type", Object::Name(b"XObject".to_vec()));
    image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
    image_dict.set("Width", Object::Integer(300));
    image_dict.set("Height", Object::Integer(300));
    image_dict.set("ColorSpace", Object::Name(b"DeviceRGB".to_vec()));
    image_dict.set("BitsPerComponent", Object::Integer(8));
    image_dict.set("Filter", Object::Name(b"DCTDecode".to_vec()));
    let image_stream = lopdf::Stream::new(image_dict, jpeg_data);
    doc.objects.insert(image_id, Object::Stream(image_stream));

    let content_stream = lopdf::Stream::new(
        lopdf::Dictionary::new(),
        b"q 300 0 0 300 0 0 cm /Im1 Do Q".to_vec(),
    );
    doc.objects
        .insert(content_id, Object::Stream(content_stream));

    let mut xobjects = lopdf::Dictionary::new();
    xobjects.set("Im1", Object::Reference(image_id));
    let mut resources = lopdf::Dictionary::new();
    resources.set("XObject", Object::Dictionary(xobjects));

    let mut page_dict = lopdf::Dictionary::new();
    page_dict.set("Type", Object::Name(b"Page".to_vec()));
    page_dict.set("Parent", Object::Reference(pages_id));
    page_dict.set("Contents", Object::Reference(content_id));
    page_dict.set("Resources", Object::Dictionary(resources));
    page_dict.set(
        "MediaBox",
        Object::Array(vec![
            Object::Integer(0),
            Object::Integer(0),
            Object::Integer(600),
            Object::Integer(800),
        ]),
    );
    doc.objects.insert(page_id, Object::Dictionary(page_dict));

    let mut pages_dict = lopdf::Dictionary::new();
    pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
    pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
    pages_dict.set("Count", Object::Integer(1));
    doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

    let mut catalog = lopdf::Dictionary::new();
    catalog.set("Type", Object::Name(b"Catalog".to_vec()));
    catalog.set("Pages", Object::Reference(pages_id));
    let catalog_id = doc.add_object(Object::Dictionary(catalog));
    doc.trailer.set("Root", Object::Reference(catalog_id));

    let temp_in = std::env::temp_dir().join(format!(
        "test_pdf_dct_in_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let temp_out = std::env::temp_dir().join(format!(
        "test_pdf_dct_out_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let _c1 = TempFileCleaner(temp_in.clone());
    let _c2 = TempFileCleaner(temp_out.clone());

    doc.save(&temp_in).unwrap();

    let options = PdfCompressionOptions {
        profile: PdfCompressionProfile::Compact,
        optimize_structure: true,
        recompress_images: true,
        target_size_kb: None,
    };

    let result = compress_pdf(&temp_in, &temp_out, &options).unwrap();
    assert!(
        result.image_count_optimized >= 1,
        "Image should have been optimized!"
    );
    assert!(
        result.compressed_bytes < result.original_bytes,
        "Output should be smaller than input!"
    );
}

#[test]
fn test_compress_pdf_grayscale_devicegray() {
    let img = image::GrayImage::from_fn(250, 250, |x, y| image::Luma([((x + y) % 256) as u8]));
    let mut jpeg_data = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_data, 95)
        .encode_image(&img)
        .unwrap();

    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let page_id = doc.new_object_id();
    let image_id = doc.new_object_id();

    let mut image_dict = lopdf::Dictionary::new();
    image_dict.set("Type", Object::Name(b"XObject".to_vec()));
    image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
    image_dict.set("Width", Object::Integer(250));
    image_dict.set("Height", Object::Integer(250));
    image_dict.set("ColorSpace", Object::Name(b"DeviceGray".to_vec()));
    image_dict.set("BitsPerComponent", Object::Integer(8));
    image_dict.set("Filter", Object::Name(b"DCTDecode".to_vec()));
    let image_stream = lopdf::Stream::new(image_dict, jpeg_data);
    doc.objects.insert(image_id, Object::Stream(image_stream));

    let mut xobjects = lopdf::Dictionary::new();
    xobjects.set("ImGray", Object::Reference(image_id));
    let mut resources = lopdf::Dictionary::new();
    resources.set("XObject", Object::Dictionary(xobjects));

    let mut page_dict = lopdf::Dictionary::new();
    page_dict.set("Type", Object::Name(b"Page".to_vec()));
    page_dict.set("Parent", Object::Reference(pages_id));
    page_dict.set("Resources", Object::Dictionary(resources));
    page_dict.set(
        "MediaBox",
        Object::Array(vec![
            Object::Integer(0),
            Object::Integer(0),
            Object::Integer(500),
            Object::Integer(500),
        ]),
    );
    doc.objects.insert(page_id, Object::Dictionary(page_dict));

    let mut pages_dict = lopdf::Dictionary::new();
    pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
    pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
    pages_dict.set("Count", Object::Integer(1));
    doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

    let mut catalog = lopdf::Dictionary::new();
    catalog.set("Type", Object::Name(b"Catalog".to_vec()));
    catalog.set("Pages", Object::Reference(pages_id));
    let catalog_id = doc.add_object(Object::Dictionary(catalog));
    doc.trailer.set("Root", Object::Reference(catalog_id));

    let temp_in = std::env::temp_dir().join(format!(
        "test_gray_in_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let temp_out = std::env::temp_dir().join(format!(
        "test_gray_out_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let _c1 = TempFileCleaner(temp_in.clone());
    let _c2 = TempFileCleaner(temp_out.clone());

    doc.save(&temp_in).unwrap();

    let options = PdfCompressionOptions {
        profile: PdfCompressionProfile::Compact,
        optimize_structure: true,
        recompress_images: true,
        target_size_kb: None,
    };

    let result = compress_pdf(&temp_in, &temp_out, &options).unwrap();
    assert!(result.image_count_optimized >= 1);

    // Verify output preserves DeviceGray
    let reloaded = Document::load(&temp_out).unwrap();
    let out_img = reloaded
        .objects
        .get(&image_id)
        .unwrap()
        .as_stream()
        .unwrap();
    let cs = out_img.dict.get(b"ColorSpace").unwrap().as_name().unwrap();
    assert_eq!(cs, b"DeviceGray");
}

#[test]
fn test_strip_page_thumbnails() {
    let (temp_path, _cleaner) = create_temp_sample_pdf();
    let mut doc = Document::load(&temp_path).unwrap();

    // Add a fake thumbnail object
    let thumb_id = doc.new_object_id();
    let thumb_stream = lopdf::Stream::new(lopdf::Dictionary::new(), vec![1, 2, 3, 4]);
    doc.objects.insert(thumb_id, Object::Stream(thumb_stream));

    let page_id = doc.get_pages().into_values().next().unwrap();
    if let Ok(Object::Dictionary(ref mut dict)) = doc.get_object_mut(page_id) {
        dict.set("Thumb", Object::Reference(thumb_id));
    }

    let temp_with_thumb = std::env::temp_dir().join(format!(
        "test_thumb_in_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let temp_stripped = std::env::temp_dir().join(format!(
        "test_thumb_out_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let _c1 = TempFileCleaner(temp_with_thumb.clone());
    let _c2 = TempFileCleaner(temp_stripped.clone());

    doc.save(&temp_with_thumb).unwrap();

    let options = PdfCompressionOptions {
        profile: PdfCompressionProfile::Balanced,
        optimize_structure: true,
        recompress_images: false,
        target_size_kb: None,
    };

    compress_pdf(&temp_with_thumb, &temp_stripped, &options).unwrap();

    let reloaded = Document::load(&temp_stripped).unwrap();
    let reloaded_page = reloaded.get_pages().into_values().next().unwrap();
    let page_dict = reloaded
        .get_object(reloaded_page)
        .unwrap()
        .as_dict()
        .unwrap();
    assert!(
        page_dict.get(b"Thumb").is_err(),
        "Thumb key should be removed from Page dictionary"
    );
    assert!(
        !reloaded.objects.contains_key(&thumb_id),
        "Thumb stream object should be pruned"
    );
}

#[test]
fn test_smask_dimensions_preserved() {
    let img = image::RgbImage::from_fn(400, 400, |x, y| {
        image::Rgb([(x % 256) as u8, (y % 256) as u8, 200])
    });
    let mut jpeg_data = Vec::new();
    image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_data, 95)
        .encode_image(&img)
        .unwrap();

    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let page_id = doc.new_object_id();
    let image_id = doc.new_object_id();
    let smask_id = doc.new_object_id();

    // Create fake SMask
    let mut smask_dict = lopdf::Dictionary::new();
    smask_dict.set("Type", Object::Name(b"XObject".to_vec()));
    smask_dict.set("Subtype", Object::Name(b"Image".to_vec()));
    smask_dict.set("Width", Object::Integer(400));
    smask_dict.set("Height", Object::Integer(400));
    smask_dict.set("ColorSpace", Object::Name(b"DeviceGray".to_vec()));
    let smask_stream = lopdf::Stream::new(smask_dict, vec![255; 400 * 400]);
    doc.objects.insert(smask_id, Object::Stream(smask_stream));

    let mut image_dict = lopdf::Dictionary::new();
    image_dict.set("Type", Object::Name(b"XObject".to_vec()));
    image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
    image_dict.set("Width", Object::Integer(400));
    image_dict.set("Height", Object::Integer(400));
    image_dict.set("ColorSpace", Object::Name(b"DeviceRGB".to_vec()));
    image_dict.set("Filter", Object::Name(b"DCTDecode".to_vec()));
    image_dict.set("SMask", Object::Reference(smask_id));
    let image_stream = lopdf::Stream::new(image_dict, jpeg_data);
    doc.objects.insert(image_id, Object::Stream(image_stream));

    let mut xobjects = lopdf::Dictionary::new();
    xobjects.set("ImSmask", Object::Reference(image_id));
    let mut resources = lopdf::Dictionary::new();
    resources.set("XObject", Object::Dictionary(xobjects));

    let mut page_dict = lopdf::Dictionary::new();
    page_dict.set("Type", Object::Name(b"Page".to_vec()));
    page_dict.set("Parent", Object::Reference(pages_id));
    page_dict.set("Resources", Object::Dictionary(resources));
    page_dict.set(
        "MediaBox",
        Object::Array(vec![
            Object::Integer(0),
            Object::Integer(0),
            Object::Integer(600),
            Object::Integer(800),
        ]),
    );
    doc.objects.insert(page_id, Object::Dictionary(page_dict));

    let mut pages_dict = lopdf::Dictionary::new();
    pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
    pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
    pages_dict.set("Count", Object::Integer(1));
    doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

    let mut catalog = lopdf::Dictionary::new();
    catalog.set("Type", Object::Name(b"Catalog".to_vec()));
    catalog.set("Pages", Object::Reference(pages_id));
    let catalog_id = doc.add_object(Object::Dictionary(catalog));
    doc.trailer.set("Root", Object::Reference(catalog_id));

    // target_max_dim = 200, smaller than 400x400
    let (out_bytes, opt_count) = compress_doc_internal(doc, 50, 200, true, true, true).unwrap();
    assert!(opt_count >= 1);

    let reloaded = Document::load_mem(&out_bytes).unwrap();
    let img_stream = reloaded
        .objects
        .get(&image_id)
        .unwrap()
        .as_stream()
        .unwrap();
    let w = img_stream.dict.get(b"Width").unwrap().as_i64().unwrap();
    let h = img_stream.dict.get(b"Height").unwrap().as_i64().unwrap();
    // Dimensions must be preserved at 400x400 to maintain SMask alignment!
    assert_eq!(w, 400);
    assert_eq!(h, 400);
}

#[test]
fn test_pdf_target_size_mode_fast() {
    let (temp_path, _cleaner) = create_temp_sample_pdf();
    let original_size = std::fs::metadata(&temp_path).unwrap().len();

    let temp_out = std::env::temp_dir().join(format!(
        "test_target_size_out_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let _c = TempFileCleaner(temp_out.clone());

    // Target size smaller than original
    let target_kb = (original_size / 2 / 1024).max(1) as u32;
    let options = PdfCompressionOptions {
        profile: PdfCompressionProfile::Balanced,
        optimize_structure: true,
        recompress_images: true,
        target_size_kb: Some(target_kb),
    };

    let result = compress_pdf(&temp_path, &temp_out, &options).unwrap();
    assert!(result.compressed_bytes > 0);
    assert!(std::fs::metadata(&temp_out).unwrap().len() > 0);
}

#[test]
fn test_load_pdf_document_with_trailing_spaces() {
    let (temp_path, _cleaner) = create_temp_sample_pdf();
    let raw = std::fs::read(&temp_path).unwrap();

    // Inject spaces after xref and startxref like Crystal Reports does
    let mut corrupted = Vec::new();
    let mut i = 0;
    while i < raw.len() {
        if raw[i..].starts_with(b"xref\n") {
            corrupted.extend_from_slice(b"xref \n");
            i += 5;
        } else if raw[i..].starts_with(b"startxref\n") {
            corrupted.extend_from_slice(b"startxref \n");
            i += 10;
        } else {
            corrupted.push(raw[i]);
            i += 1;
        }
    }

    let temp_corrupted = std::env::temp_dir().join(format!(
        "test_spaces_pdf_{}.pdf",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let _c = TempFileCleaner(temp_corrupted.clone());
    std::fs::write(&temp_corrupted, corrupted).unwrap();

    // Standard Document::load will fail with Xref(Start) on this
    // But load_pdf_document must recover and succeed!
    let loaded = load_pdf_document(&temp_corrupted);
    assert!(
        loaded.is_ok(),
        "load_pdf_document should recover from trailing spaces in xref keywords"
    );
    assert_eq!(loaded.unwrap().get_pages().len(), 1);
}

#[test]
fn test_flate_raw_raster_image_compression() {
    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let page_id = doc.new_object_id();
    let image_id = doc.new_object_id();

    // Smooth gradient RGB pixel samples so JPEG compresses better than Flate
    let raw_pixels: Vec<u8> = (0..100 * 100)
        .flat_map(|i| {
            let x = (i % 100) as u8;
            let y = (i / 100) as u8;
            [x, y, 128]
        })
        .collect();
    let mut compressed_flate = Vec::new();
    {
        use flate2::write::ZlibEncoder;
        use flate2::Compression;
        use std::io::Write;
        let mut encoder = ZlibEncoder::new(&mut compressed_flate, Compression::default());
        encoder.write_all(&raw_pixels).unwrap();
    }

    let mut image_dict = lopdf::Dictionary::new();
    image_dict.set("Type", Object::Name(b"XObject".to_vec()));
    image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
    image_dict.set("Width", Object::Integer(100));
    image_dict.set("Height", Object::Integer(100));
    image_dict.set("ColorSpace", Object::Name(b"DeviceRGB".to_vec()));
    image_dict.set("BitsPerComponent", Object::Integer(8));
    image_dict.set("Filter", Object::Name(b"FlateDecode".to_vec()));

    let image_stream = lopdf::Stream::new(image_dict, compressed_flate);
    doc.objects.insert(image_id, Object::Stream(image_stream));

    let mut page_dict = lopdf::Dictionary::new();
    page_dict.set("Type", Object::Name(b"Page".to_vec()));
    page_dict.set("Parent", Object::Reference(pages_id));
    let mut xobjects = lopdf::Dictionary::new();
    xobjects.set("Im1", Object::Reference(image_id));
    let mut resources = lopdf::Dictionary::new();
    resources.set("XObject", Object::Dictionary(xobjects));
    page_dict.set("Resources", Object::Dictionary(resources));
    page_dict.set(
        "MediaBox",
        Object::Array(vec![0.into(), 0.into(), 500.into(), 500.into()]),
    );
    doc.objects.insert(page_id, Object::Dictionary(page_dict));

    let mut pages_dict = lopdf::Dictionary::new();
    pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
    pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
    pages_dict.set("Count", Object::Integer(1));
    doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

    let mut catalog = lopdf::Dictionary::new();
    catalog.set("Type", Object::Name(b"Catalog".to_vec()));
    catalog.set("Pages", Object::Reference(pages_id));
    let catalog_id = doc.add_object(Object::Dictionary(catalog));
    doc.trailer.set("Root", Object::Reference(catalog_id));

    let (out_bytes, opt_count) = compress_doc_internal(doc, 70, 1600, true, true, true).unwrap();
    assert!(
        opt_count >= 1,
        "Raw FlateDecode raster image should be detected and recompressed to DCTDecode"
    );

    let reloaded = Document::load_mem(&out_bytes).unwrap();
    let stream = reloaded
        .objects
        .get(&image_id)
        .unwrap()
        .as_stream()
        .unwrap();
    assert_eq!(
        stream.dict.get(b"Filter").unwrap().as_name().unwrap(),
        b"DCTDecode"
    );
}

#[test]
fn test_diagnose_plan1() {
    let path = Path::new(r"C:\Users\Steven\Downloads\plan 1.pdf");
    if !path.exists() {
        println!("plan 1.pdf not found");
        return;
    }

    let doc = load_pdf_document(path).unwrap();
    assert_eq!(doc.get_pages().len(), 2);

    let opts = PdfCompressionOptions::default();
    let prev = generate_pdf_preview(path, &opts).unwrap();
    assert_eq!(prev.total_pages, 2);
    assert!(prev.original_bytes > 0);
    assert!(!prev.original_page_pdf_base64.is_empty());

    let temp_out = std::env::temp_dir().join("plan1_out_balanced.pdf");
    let _c = TempFileCleaner(temp_out.clone());
    let res = compress_pdf(path, &temp_out, &opts).unwrap();
    assert_eq!(prev.estimated_bytes, res.compressed_bytes);
    assert_eq!(prev.saved_percentage, res.saved_percentage);
    assert!(res.compressed_bytes < res.original_bytes);
    assert!(res.image_count_optimized > 0);
}

fn make_transparent_test_png() -> Vec<u8> {
    let img = image::RgbaImage::from_fn(4, 4, |x, _y| {
        if x < 2 {
            image::Rgba([0, 128, 255, 255])
        } else {
            image::Rgba([0, 0, 0, 0])
        }
    });
    let mut bytes = Vec::new();
    image::DynamicImage::ImageRgba8(img)
        .write_to(&mut Cursor::new(&mut bytes), image::ImageFormat::Png)
        .unwrap();
    bytes
}

#[test]
fn test_save_pdf_page_image_all_formats_and_padding() {
    let dir = std::env::temp_dir().join(format!(
        "filemint_test_pdf2img_{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    std::fs::create_dir_all(&dir).unwrap();
    let fake_pdf = dir.join("rapport.pdf");
    std::fs::write(&fake_pdf, b"%PDF-1.4").unwrap();

    let png_bytes = make_transparent_test_png();
    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    // Test jpg, jpeg, png, webp extensions & 2-digit padding
    for fmt in ["jpg", "jpeg", "png", "webp"] {
        let res = save_pdf_page_image(
            &fake_pdf,
            1,
            5,
            &png_bytes,
            fmt,
            85,
            false,
            fmt == "png" || fmt == "webp",
            &dest,
            None,
        )
        .unwrap();
        assert_eq!(res.file_name, format!("rapport_page_01.{}", fmt));
        assert!(Path::new(&res.output_path).exists());
        assert!(res.size_bytes > 0);
    }

    // Verify transparency preserved for PNG and flattened to white for JPG
    let saved_png = image::open(dir.join("rapport_page_01.png"))
        .unwrap()
        .to_rgba8();
    assert_eq!(saved_png.get_pixel(3, 0)[3], 0);
    let saved_jpg = image::open(dir.join("rapport_page_01.jpg"))
        .unwrap()
        .to_rgb8();
    let white_px = saved_jpg.get_pixel(3, 0);
    assert!(white_px[0] > 240 && white_px[1] > 240 && white_px[2] > 240);

    // Verify PNG flattened to white when transparent_bg = false
    let res_flat = save_pdf_page_image(
        &fake_pdf, 2, 120, &png_bytes, "png", 90, true, false, &dest, None,
    )
    .unwrap();
    assert_eq!(res_flat.file_name, "rapport_page_002.png");
    let saved_flat = image::open(&res_flat.output_path).unwrap().to_rgba8();
    assert_eq!(saved_flat.get_pixel(3, 0)[3], 255);
    assert_eq!(saved_flat.get_pixel(3, 0)[0], 255);

    // Verify collision avoidance (" (1)")
    let res_dup = save_pdf_page_image(
        &fake_pdf, 1, 5, &png_bytes, "jpg", 85, false, false, &dest, None,
    )
    .unwrap();
    assert_eq!(res_dup.file_name, "rapport_page_01 (1).jpg");

    // Verify invalid format is rejected
    let err = save_pdf_page_image(
        &fake_pdf, 1, 5, &png_bytes, "bmp", 85, false, false, &dest, None,
    );
    assert!(err.is_err());

    // Cleanup
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_save_pdf_page_image_webp_passthrough() {
    let dir = std::env::temp_dir().join(format!(
        "filemint_test_pdf2img_webp_{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0)
    ));
    std::fs::create_dir_all(&dir).unwrap();
    let fake_pdf = dir.join("doc.pdf");
    std::fs::write(&fake_pdf, b"%PDF-1.4").unwrap();

    let fake_webp = b"RIFF\x10\x00\x00\x00WEBPVP8 \x04\x00\x00\x00\x01\x02\x03\x04";
    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: true,
        subfolder_name: None,
    };

    let res = save_pdf_page_image(
        &fake_pdf, 3, 12, fake_webp, "webp", 75, false, false, &dest, None,
    )
    .unwrap();
    assert_eq!(res.file_name, "doc_page_03.webp");
    let saved = std::fs::read(&res.output_path).unwrap();
    assert_eq!(saved, fake_webp);

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_save_watermarked_pdf_flattens_pages() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_wm_pdf_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();
    let fake_pdf = dir.join("justificatif.pdf");

    // Build a minimal real JPEG via the image crate
    let img = image::DynamicImage::new_rgb8(40, 60);
    let mut jpeg = Vec::new();
    img.write_to(&mut Cursor::new(&mut jpeg), image::ImageFormat::Jpeg)
        .unwrap();

    let pages = vec![
        WatermarkedPdfPage {
            jpeg_bytes: jpeg.clone(),
            width: 40,
            height: 60,
            page_width_pt: 595.0,
            page_height_pt: 842.0,
        },
        WatermarkedPdfPage {
            jpeg_bytes: jpeg,
            width: 40,
            height: 60,
            page_width_pt: 595.0,
            page_height_pt: 842.0,
        },
    ];

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    let res1 = save_watermarked_pdf(&fake_pdf, &pages, &dest, None).unwrap();
    assert_eq!(res1.file_name, "justificatif_filigrane.pdf");
    let reopened = Document::load(&res1.output_path).unwrap();
    assert_eq!(reopened.get_pages().len(), 2);

    let res2 = save_watermarked_pdf(&fake_pdf, &pages, &dest, None).unwrap();
    assert_eq!(res2.file_name, "justificatif_filigrane (1).pdf");

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_save_images_as_pdf_multiple_sizes() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_img2pdf_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();

    let img1_path = dir.join("page1.png");
    let img2_path = dir.join("page2.jpg");
    image::DynamicImage::new_rgba8(120, 80)
        .save(&img1_path)
        .unwrap();
    image::DynamicImage::new_rgb8(80, 120)
        .save(&img2_path)
        .unwrap();

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    let opts = ImagesToPdfOptions {
        page_size: ImagesToPdfPageSize::A4,
        orientation: ImagesToPdfOrientation::Auto,
        margin_pt: 20.0,
        jpeg_quality: 85,
        output_name: "dossier:test?.pdf".to_string(),
    };

    let res1 = save_images_as_pdf(&[img1_path.clone(), img2_path.clone()], &opts, &dest).unwrap();
    assert_eq!(res1.file_name, "dossier_test_.pdf");
    let doc = Document::load(&res1.output_path).unwrap();
    assert_eq!(doc.get_pages().len(), 2);

    let res2 = save_images_as_pdf(&[img1_path, img2_path], &opts, &dest).unwrap();
    assert_eq!(res2.file_name, "dossier_test_ (1).pdf");

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_protect_and_unlock_pdf_round_trip() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_sec_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();

    let src_pdf = dir.join("contrat.pdf");
    std::fs::write(&src_pdf, SAMPLE_PDF_BYTES).unwrap();
    assert!(!is_pdf_encrypted(&src_pdf).unwrap());

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    // Unlocking an unencrypted PDF must fail
    assert!(unlock_pdf_with_password(&src_pdf, "S3cret!2026", &dest, None).is_err());

    let protected = protect_pdf_with_password(
        &src_pdf,
        "S3cret!2026",
        &PdfSecurityOptions::default(),
        &dest,
        None,
    )
    .unwrap();
    assert_eq!(protected.file_name, "contrat_protege.pdf");
    let protected_path = PathBuf::from(&protected.output_path);
    assert!(is_pdf_encrypted(&protected_path).unwrap());

    // Re-protecting an already encrypted PDF must fail
    assert!(protect_pdf_with_password(
        &protected_path,
        "Other!2026",
        &PdfSecurityOptions::default(),
        &dest,
        None,
    )
    .is_err());

    // Wrong password must fail
    assert!(unlock_pdf_with_password(&protected_path, "wrong", &dest, None).is_err());

    // Right password unlocks cleanly and preserves all pages & stream content
    let unlocked = unlock_pdf_with_password(&protected_path, "S3cret!2026", &dest, None).unwrap();
    assert_eq!(unlocked.file_name, "contrat_protege_deverrouille.pdf");
    let unlocked_path = PathBuf::from(&unlocked.output_path);
    assert!(!is_pdf_encrypted(&unlocked_path).unwrap());
    let doc = Document::load(&unlocked_path).unwrap();
    assert_eq!(doc.get_pages().len(), 1);
    let page_id = *doc.get_pages().get(&1).unwrap();
    let page_content = doc.get_page_content(page_id);
    let content_str = String::from_utf8_lossy(&page_content);
    assert!(
        content_str.contains("Hello World!"),
        "Decrypted page content missing expected text: {}",
        content_str
    );

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_organize_pdf_pages_reorder_rotate_and_delete() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_org_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();

    // Build a 3-page PDF with distinct text on each page
    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let font_id = doc.add_object(dictionary! {
        "Type" => "Font",
        "Subtype" => "Type1",
        "BaseFont" => "Courier",
    });
    let resources_id = doc.add_object(dictionary! {
        "Font" => dictionary! { "F1" => font_id },
    });
    let mut kids = Vec::new();
    for label in ["PAGE_ONE", "PAGE_TWO", "PAGE_THREE"] {
        let content_str = format!("BT /F1 24 Tf 100 600 Td ({}) Tj ET", label);
        let content_id = doc.add_object(Stream::new(dictionary! {}, content_str.into_bytes()));
        let page_id = doc.add_object(dictionary! {
            "Type" => "Page",
            "Parent" => pages_id,
            "MediaBox" => vec![0.into(), 0.into(), 595.into(), 842.into()],
            "Resources" => resources_id,
            "Contents" => content_id,
        });
        kids.push(Object::Reference(page_id));
    }
    doc.objects.insert(
        pages_id,
        Object::Dictionary(dictionary! {
            "Type" => "Pages",
            "Kids" => kids,
            "Count" => 3,
        }),
    );
    let catalog_id = doc.add_object(dictionary! {
        "Type" => "Catalog",
        "Pages" => pages_id,
    });
    doc.trailer.set("Root", catalog_id);
    let src_pdf = dir.join("dossier.pdf");
    doc.save(&src_pdf).unwrap();

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    // Delete page 2, swap 3 before 1, rotate page 3 by +90 and page 1 by -90 (=270)
    let ops = vec![
        PdfPageOperation {
            page_number: 3,
            rotation_delta: 90,
            source_path: None,
        },
        PdfPageOperation {
            page_number: 1,
            rotation_delta: -90,
            source_path: None,
        },
    ];
    let res = organize_pdf_pages(&src_pdf, &ops, &dest, None).unwrap();
    assert_eq!(res.file_name, "dossier_organise.pdf");

    let out_doc = Document::load(&res.output_path).unwrap();
    let out_pages = out_doc.get_pages();
    assert_eq!(out_pages.len(), 2);

    let p1_id = *out_pages.get(&1).unwrap();
    let p2_id = *out_pages.get(&2).unwrap();
    let p1_rot = out_doc
        .get_dictionary(p1_id)
        .unwrap()
        .get(b"Rotate")
        .unwrap()
        .as_i64()
        .unwrap();
    let p2_rot = out_doc
        .get_dictionary(p2_id)
        .unwrap()
        .get(b"Rotate")
        .unwrap()
        .as_i64()
        .unwrap();
    assert_eq!(p1_rot, 90);
    assert_eq!(p2_rot, 270);
    assert!(String::from_utf8_lossy(&out_doc.get_page_content(p1_id)).contains("PAGE_THREE"));
    assert!(String::from_utf8_lossy(&out_doc.get_page_content(p2_id)).contains("PAGE_ONE"));

    // Empty operations must fail
    assert!(organize_pdf_pages(&src_pdf, &[], &dest, None).is_err());

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_pdf_metadata_inspect_and_strip() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_meta_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();

    let mut doc = Document::load_mem(SAMPLE_PDF_BYTES).unwrap();
    let info_id = doc.add_object(dictionary! {
        "Title" => Object::string_literal("Secret Contract"),
        "Author" => Object::string_literal("Alice Example"),
        "Subject" => Object::String(b"Parcours simplifi\xE9".to_vec(), lopdf::StringFormat::Literal),
        "Keywords" => Object::String(b"\xFE\xFF\x00R\x00\xE9\x00s\x00u\x00m\x00\xE9".to_vec(), lopdf::StringFormat::Hexadecimal),
        "Creator" => Object::String("\u{FEFF}Qualité".as_bytes().to_vec(), lopdf::StringFormat::Literal),
        "Producer" => Object::String("Générateur éàç".as_bytes().to_vec(), lopdf::StringFormat::Literal),
        "Currency" => Object::String(b"10 \xA0".to_vec(), lopdf::StringFormat::Literal),
    });
    doc.trailer.set("Info", info_id);

    let xmp_id = doc.add_object(Stream::new(
        dictionary! {
            "Type" => "Metadata",
            "Subtype" => "XML",
        },
        b"<x:xmpmeta/>".to_vec(),
    ));
    let catalog_id = doc.trailer.get(b"Root").unwrap().as_reference().unwrap();
    doc.get_dictionary_mut(catalog_id)
        .unwrap()
        .set("Metadata", xmp_id);

    let thumb_id = doc.add_object(Stream::new(dictionary! {}, vec![1, 2, 3, 4]));
    let page_id = *doc.get_pages().get(&1).unwrap();
    doc.get_dictionary_mut(page_id)
        .unwrap()
        .set("Thumb", thumb_id);

    let src_pdf = dir.join("rapport.pdf");
    doc.save(&src_pdf).unwrap();

    let summary = get_pdf_metadata_summary(&src_pdf).unwrap();
    assert!(!summary.is_encrypted);
    assert!(summary.has_xmp_metadata);
    assert_eq!(summary.thumbnail_count, 1);
    assert!(summary
        .info_fields
        .iter()
        .any(|f| f.key == "Author" && f.value == "Alice Example"));
    assert!(summary
        .info_fields
        .iter()
        .any(|f| f.key == "Subject" && f.value == "Parcours simplifié"));
    assert!(summary
        .info_fields
        .iter()
        .any(|f| f.key == "Keywords" && f.value == "Résumé"));
    assert!(summary
        .info_fields
        .iter()
        .any(|f| f.key == "Creator" && f.value == "Qualité"));
    assert!(summary
        .info_fields
        .iter()
        .any(|f| f.key == "Producer" && f.value == "Générateur éàç"));
    assert!(summary
        .info_fields
        .iter()
        .any(|f| f.key == "Currency" && f.value == "10 €"));

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    let res =
        strip_pdf_metadata(&src_pdf, &PdfMetadataStripOptions::default(), &dest, None).unwrap();
    assert_eq!(res.file_name, "rapport_nettoye.pdf");

    let cleaned = get_pdf_metadata_summary(&PathBuf::from(&res.output_path)).unwrap();
    assert!(cleaned.info_fields.is_empty());
    assert!(!cleaned.has_xmp_metadata);
    assert_eq!(cleaned.thumbnail_count, 0);

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_pdf_metadata_strip_options_honored_individually() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_meta_ind_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();

    let mut doc = Document::load_mem(SAMPLE_PDF_BYTES).unwrap();
    let info_id = doc.add_object(dictionary! {
        "Author" => Object::string_literal("Keep Or Strip"),
    });
    doc.trailer.set("Info", info_id);
    let xmp_id = doc.add_object(Stream::new(
        dictionary! { "Type" => "Metadata", "Subtype" => "XML" },
        b"<x:xmpmeta/>".to_vec(),
    ));
    let catalog_id = doc.trailer.get(b"Root").unwrap().as_reference().unwrap();
    doc.get_dictionary_mut(catalog_id)
        .unwrap()
        .set("Metadata", xmp_id);
    let thumb_id = doc.add_object(Stream::new(dictionary! {}, vec![1, 2, 3]));
    let page_id = *doc.get_pages().get(&1).unwrap();
    doc.get_dictionary_mut(page_id)
        .unwrap()
        .set("Thumb", thumb_id);

    let src_pdf = dir.join("source.pdf");
    doc.save(&src_pdf).unwrap();

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    // Strip XMP only -> /Info and /Thumb preserved
    let xmp_only = strip_pdf_metadata(
        &src_pdf,
        &PdfMetadataStripOptions {
            strip_info: false,
            strip_xmp: true,
            strip_thumbnails: false,
            strip_annotations: false,
        },
        &dest,
        None,
    )
    .unwrap();
    let s1 = get_pdf_metadata_summary(&PathBuf::from(&xmp_only.output_path)).unwrap();
    assert!(!s1.has_xmp_metadata);
    assert_eq!(s1.info_fields.len(), 1);
    assert_eq!(s1.thumbnail_count, 1);

    // Strip Info only -> XMP and /Thumb preserved
    let info_only = strip_pdf_metadata(
        &src_pdf,
        &PdfMetadataStripOptions {
            strip_info: true,
            strip_xmp: false,
            strip_thumbnails: false,
            strip_annotations: false,
        },
        &dest,
        None,
    )
    .unwrap();
    let s2 = get_pdf_metadata_summary(&PathBuf::from(&info_only.output_path)).unwrap();
    assert!(s2.info_fields.is_empty());
    assert!(s2.has_xmp_metadata);
    assert_eq!(s2.thumbnail_count, 1);

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_pdf_security_permissions_reflect_selected_flags() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_perms_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();
    let src_pdf = dir.join("doc.pdf");
    std::fs::write(&src_pdf, SAMPLE_PDF_BYTES).unwrap();

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    let restricted = protect_pdf_with_password(
        &src_pdf,
        "Pass!123",
        &PdfSecurityOptions {
            allow_print: false,
            allow_copy: false,
            allow_modify: false,
        },
        &dest,
        None,
    )
    .unwrap();
    let permissive = protect_pdf_with_password(
        &src_pdf,
        "Pass!123",
        &PdfSecurityOptions {
            allow_print: true,
            allow_copy: true,
            allow_modify: true,
        },
        &dest,
        None,
    )
    .unwrap();

    let read_p = |path: &str| -> i64 {
        let doc = Document::load(path).unwrap();
        let enc_id = doc.trailer.get(b"Encrypt").unwrap().as_reference().unwrap();
        doc.get_dictionary(enc_id)
            .unwrap()
            .get(b"P")
            .unwrap()
            .as_i64()
            .unwrap()
    };

    assert_ne!(
        read_p(&restricted.output_path),
        read_p(&permissive.output_path),
        "Permission bits /P must change when allow_print/copy/modify toggles change"
    );

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_organize_pdf_pages_full_rotation_wraps_and_duplicates() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_org_wrap_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();
    let src_pdf = dir.join("single.pdf");
    std::fs::write(&src_pdf, SAMPLE_PDF_BYTES).unwrap();

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    // Full 360° rotation normalizes to 0 (no /Rotate key), plus page duplicated to 2 pages
    let ops = vec![
        PdfPageOperation {
            page_number: 1,
            rotation_delta: 360,
            source_path: None,
        },
        PdfPageOperation {
            page_number: 1,
            rotation_delta: 180,
            source_path: None,
        },
    ];
    let res = organize_pdf_pages(&src_pdf, &ops, &dest, None).unwrap();
    let out_doc = Document::load(&res.output_path).unwrap();
    let pages = out_doc.get_pages();
    assert_eq!(pages.len(), 2);
    let p1 = out_doc.get_dictionary(*pages.get(&1).unwrap()).unwrap();
    let p2 = out_doc.get_dictionary(*pages.get(&2).unwrap()).unwrap();
    assert!(
        p1.get(b"Rotate").is_err(),
        "360° rotation should normalize to omitted /Rotate"
    );
    assert_eq!(p2.get(b"Rotate").unwrap().as_i64().unwrap(), 180);

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_organize_pdf_pages_inserts_external_pdf_pages() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_org_ext_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();

    let make_pdf = |name: &str, labels: &[&str]| {
        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        let mut kids = Vec::new();
        for label in labels {
            let content_id = doc.add_object(Stream::new(
                dictionary! {},
                format!("BT /F1 12 Tf ({}) Tj ET", label).into_bytes(),
            ));
            let page_id = doc.add_object(dictionary! {
                "Type" => "Page",
                "Parent" => pages_id,
                "MediaBox" => vec![0.into(), 0.into(), 595.into(), 842.into()],
                "Contents" => content_id,
            });
            kids.push(page_id.into());
        }
        let pages_dict = dictionary! {
            "Type" => "Pages",
            "Kids" => kids,
            "Count" => labels.len() as i64,
        };
        doc.objects.insert(pages_id, Object::Dictionary(pages_dict));
        let catalog_id = doc.add_object(dictionary! {
            "Type" => "Catalog",
            "Pages" => pages_id,
        });
        doc.trailer.set("Root", catalog_id);
        let path = dir.join(name);
        doc.save(&path).unwrap();
        path
    };

    let primary_pdf = make_pdf("contrat.pdf", &["MAIN_1", "MAIN_2"]);
    let annex_pdf = make_pdf("annexe.pdf", &["ANNEX_1", "ANNEX_2"]);

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    let annex_str = annex_pdf.to_string_lossy().to_string();
    let ops = vec![
        PdfPageOperation {
            page_number: 1,
            rotation_delta: 0,
            source_path: None,
        },
        PdfPageOperation {
            page_number: 2,
            rotation_delta: 90,
            source_path: Some(annex_str.clone()),
        },
        PdfPageOperation {
            page_number: 2,
            rotation_delta: 0,
            source_path: None,
        },
    ];

    let res = organize_pdf_pages(&primary_pdf, &ops, &dest, None).unwrap();
    assert_eq!(res.file_name, "contrat_organise.pdf");

    let out_doc = Document::load(&res.output_path).unwrap();
    let pages = out_doc.get_pages();
    assert_eq!(pages.len(), 3);
    assert!(
        String::from_utf8_lossy(&out_doc.get_page_content(*pages.get(&1).unwrap()))
            .contains("MAIN_1")
    );
    let p2_id = *pages.get(&2).unwrap();
    assert!(String::from_utf8_lossy(&out_doc.get_page_content(p2_id)).contains("ANNEX_2"));
    assert_eq!(
        out_doc
            .get_dictionary(p2_id)
            .unwrap()
            .get(b"Rotate")
            .unwrap()
            .as_i64()
            .unwrap(),
        90
    );
    assert!(
        String::from_utf8_lossy(&out_doc.get_page_content(*pages.get(&3).unwrap()))
            .contains("MAIN_2")
    );

    // Invalid page number on external PDF must fail cleanly
    let bad_ops = vec![PdfPageOperation {
        page_number: 99,
        rotation_delta: 0,
        source_path: Some(annex_str),
    }];
    assert!(organize_pdf_pages(&primary_pdf, &bad_ops, &dest, None).is_err());

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_resolve_pdf_output_stem_sanitizes_and_expands_placeholders() {
    let p = Path::new("/tmp/contrat.pdf");
    assert_eq!(
        resolve_pdf_output_stem(p, "_organise", None).unwrap(),
        "contrat_organise"
    );
    assert_eq!(
        resolve_pdf_output_stem(p, "_organise", Some("   ")).unwrap(),
        "contrat_organise"
    );
    assert_eq!(
        resolve_pdf_output_stem(p, "_organise", Some("{nom}_final.pdf")).unwrap(),
        "contrat_final"
    );
    assert_eq!(
        resolve_pdf_output_stem(p, "_nettoye", Some("dossier:2027/export?.PDF")).unwrap(),
        "dossier_2027_export_"
    );
}

#[test]
fn test_pdf_compression_profiles_monotonicity() {
    let unique_id = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let dir = std::env::temp_dir().join(format!("filemint_pdf_prof_{}", unique_id));
    std::fs::create_dir_all(&dir).unwrap();

    // Create an image-heavy PDF via save_images_as_pdf so profiles meaningfully differentiate
    let img_path = dir.join("photo.png");
    let mut rgb = image::ImageBuffer::new(1600, 1200);
    for (x, y, px) in rgb.enumerate_pixels_mut() {
        *px = image::Rgb([
            ((x * 3 + y) % 255) as u8,
            ((x + y * 5) % 255) as u8,
            ((x * 2 + y * 2) % 255) as u8,
        ]);
    }
    image::DynamicImage::ImageRgb8(rgb).save(&img_path).unwrap();

    let dest = crate::engine::file_manager::DestinationConfig {
        mode: crate::engine::file_manager::DestinationMode::Custom(
            dir.to_string_lossy().to_string(),
        ),
        custom_suffix: None,
        naming_pattern: None,
        overwrite_existing: false,
        subfolder_name: None,
    };

    let created = save_images_as_pdf(
        &[img_path],
        &ImagesToPdfOptions {
            page_size: ImagesToPdfPageSize::A4,
            orientation: ImagesToPdfOrientation::Auto,
            margin_pt: 10.0,
            jpeg_quality: 95,
            output_name: "heavy".to_string(),
        },
        &dest,
    )
    .unwrap();
    let src_pdf = PathBuf::from(&created.output_path);

    let run_profile = |profile: PdfCompressionProfile, name: &str| -> u64 {
        let out = dir.join(name);
        let res = compress_pdf(
            &src_pdf,
            &out,
            &PdfCompressionOptions {
                profile,
                optimize_structure: true,
                recompress_images: true,
                target_size_kb: None,
            },
        )
        .unwrap();
        assert_eq!(Document::load(&out).unwrap().get_pages().len(), 1);
        res.compressed_bytes
    };

    let readable = run_profile(PdfCompressionProfile::Readable, "readable.pdf");
    let balanced = run_profile(PdfCompressionProfile::Balanced, "balanced.pdf");
    let compact = run_profile(PdfCompressionProfile::Compact, "compact.pdf");

    assert!(
        compact <= balanced && balanced <= readable,
        "Expected Compact ({compact}) <= Balanced ({balanced}) <= Readable ({readable})"
    );

    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn test_compress_pdf_never_returns_larger_file() {
    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let content_id = doc.add_object(Stream::new(dictionary! {}, b"BT /F1 12 Tf ET".to_vec()));
    let font_id = doc.add_object(dictionary! {
        "Type" => "Font",
        "Subtype" => "Type1",
        "BaseFont" => "Helvetica",
    });
    let page_id = doc.add_object(dictionary! {
        "Type" => "Page",
        "Parent" => pages_id,
        "MediaBox" => vec![0.into(), 0.into(), 595.into(), 842.into()],
        "Contents" => content_id,
        "Resources" => dictionary! { "Font" => dictionary! { "F1" => font_id } },
    });
    let pages = dictionary! {
        "Type" => "Pages",
        "Kids" => vec![page_id.into()],
        "Count" => 1,
    };
    doc.objects.insert(pages_id, Object::Dictionary(pages));
    let catalog_id = doc.add_object(dictionary! {
        "Type" => "Catalog",
        "Pages" => pages_id,
    });
    doc.trailer.set("Root", catalog_id);
    doc.compress();

    let dir = std::env::temp_dir().join(format!(
        "filemint_pdf_no_bloat_{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    std::fs::create_dir_all(&dir).unwrap();
    let temp_in = dir.join("already_compact.pdf");
    let temp_out = dir.join("out.pdf");
    doc.save(&temp_in).unwrap();

    // Force a tie/bloat case where re-saving with lopdf cannot beat the already-compact input.
    let res = compress_pdf(
        &temp_in,
        &temp_out,
        &PdfCompressionOptions {
            profile: PdfCompressionProfile::Readable,
            optimize_structure: false,
            recompress_images: false,
            target_size_kb: None,
        },
    )
    .unwrap();
    let tight_orig = std::fs::read(&temp_in).unwrap();
    assert_eq!(res.compressed_bytes, tight_orig.len() as u64);
    assert_eq!(res.saved_percentage, 0.0);
    assert_eq!(res.image_count_optimized, 0);
    assert_eq!(std::fs::read(&temp_out).unwrap(), tight_orig);

    // Same guarantee when optimize_structure saves with uncompressed classic xref that ties/grows.
    let temp_in2 = dir.join("tight_obj.pdf");
    let temp_out2 = dir.join("tight_obj_out.pdf");
    std::fs::write(&temp_in2, &tight_orig).unwrap();
    let res2 = compress_pdf(
        &temp_in2,
        &temp_out2,
        &PdfCompressionOptions {
            profile: PdfCompressionProfile::Balanced,
            optimize_structure: true,
            recompress_images: true,
            target_size_kb: None,
        },
    )
    .unwrap();
    assert_eq!(res2.compressed_bytes, tight_orig.len() as u64);
    assert_eq!(res2.saved_percentage, 0.0);
    let _ = std::fs::remove_dir_all(&dir);
}
