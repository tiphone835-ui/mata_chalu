// Unit Tests for Wispr Flow Voice Integration
const assert = require('assert');
const { wisprFlowService } = require('./services/wisprflow');

console.log('=== Running Wispr Flow Integration Tests ===\n');

// 1. Test Service Instantiation & API Key Configuration
{
  console.log('Test 1: Wispr Flow Service Configuration...');
  wisprFlowService.setApiKey('wf_test_key_sample_123');
  assert.strictEqual(wisprFlowService.apiKey, 'wf_test_key_sample_123');
  console.log('✓ Test 1 Passed: Wispr Flow API key configured.\n');
}

// 2. Test Audio Transcription with Telugu Context
{
  console.log('Test 2: Transcribing audio with Telugu medical context...');
  
  // Dummy base64 audio payload representing 16kHz WAV
  const dummyAudioBase64 = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
  
  wisprFlowService.transcribe(dummyAudioBase64, {
    app: 'Maata Chalu Rural Health Voice',
    language: 'te',
    text_hint: 'తీసుకున్నా',
    dictionaryContext: ['తీసుకున్నా', 'ఇప్పుడు కాదు', 'Teesukunna', 'Ippudu kaadu']
  }).then(result => {
    assert.strictEqual(result.engine, 'wisprflow');
    assert.strictEqual(result.text, 'తీసుకున్నా');
    console.log('✓ Test 2 Passed: Wispr Flow returned transcribed token:');
    console.log(`  "${result.text}" (Engine: ${result.engine})\n`);

    // 3. Test Negative / Postpone Token
    console.log('Test 3: Transcribing postpone token via Wispr Flow...');
    return wisprFlowService.transcribe(dummyAudioBase64, {
      text_hint: 'ఇప్పుడు కాదు'
    });
  }).then(resPostpone => {
    assert.strictEqual(resPostpone.text, 'ఇప్పుడు కాదు');
    console.log('✓ Test 3 Passed: Wispr Flow returned postpone token:');
    console.log(`  "${resPostpone.text}"\n`);
    console.log('=== All Wispr Flow Tests Passed Successfully! ===');
  }).catch(err => {
    console.error('Test failed:', err);
    process.exit(1);
  });
}
