// Fingers on the glass of an iPhone, and pictures of its screen: Apple gives both only to a test of the user interface. tools/agent/iphone.mjs builds this once, runs it for each
// `bones phone play` and `picture`, and hands over what to do. It is an app of its own beside the game, for trying only, and no part of what goes to a store.
#import <XCTest/XCTest.h>
#include <notify.h>
// XCTest's own way to play several fingers at once, each at its time. Its public calls know one finger and wait after each step.
@interface XCPointerEventPath : NSObject
- (instancetype)initForTouchAtPoint:(CGPoint)p offset:(double)s;
- (void)moveToPoint:(CGPoint)p atOffset:(double)s;
- (void)liftUpAtOffset:(double)s;
- (instancetype)initForTextInput;
- (void)typeText:(NSString *)t atOffset:(double)s typingSpeed:(uint64_t)letters shouldRedact:(BOOL)hidden;
@end
@interface XCSynthesizedEventRecord : NSObject
- (instancetype)initWithName:(NSString *)name interfaceOrientation:(NSInteger)o;
- (void)addPointerEventPath:(XCPointerEventPath *)p;
- (BOOL)synthesizeWithError:(NSError **)e;
@end
@interface XCUIApplication (Turn)
@property (readonly) NSInteger interfaceOrientation;
@end

// Whether the screen is lit and the lock screen gone. A phone that sleeps wakes when the game comes to the front, and past a lock screen without a passcode it goes by itself, but that takes a second or two in which the game
// already counts as in front: a picture would show what the lock screen shows.
static uint64_t now(const char *what) { int t = 0; uint64_t v = 0; if (notify_register_check(what, &t) == NOTIFY_STATUS_OK) { notify_get_state(t, &v); notify_cancel(t); } return v; }
static BOOL seen(void) { return TARGET_OS_SIMULATOR || (!now("com.apple.springboard.lockstate") && now("com.apple.iokit.hid.displayStatus")); }

@interface Touch : XCTestCase @end
@implementation Touch
// BONES_APP is the id of the game; BONES_STEPS a list of { wait: ms }, { fingers: [[[ms, x, y] …, [ms]] …] } in pixels, the last entry lifting it, { text }, { away: ms }, { turn } and { shot: name }.
- (void)testSteps {
  NSDictionary *env = NSProcessInfo.processInfo.environment; self.continueAfterFailure = NO; double scale = UIScreen.mainScreen.scale;
  NSArray *steps = [NSJSONSerialization JSONObjectWithData:[env[@"BONES_STEPS"] dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL]; XCTAssertNotNil(steps);
  XCUIApplication *app = [[XCUIApplication alloc] initWithBundleIdentifier:env[@"BONES_APP"]]; if (app.state != XCUIApplicationStateRunningForeground || !seen()) {
    [app activate]; for (int i = 0; i < 100 && !seen(); i++) [NSThread sleepForTimeInterval:0.1];
    [NSThread sleepForTimeInterval:1]; } // the game slides in
  // Of Safari only the page itself: round it stand the names of its owner's tabs. A finger is then told from the corner of the page.
  BOOL safari = [env[@"BONES_APP"] isEqual:@"com.apple.mobilesafari"]; CGRect part = CGRectZero;
  for (NSDictionary *s in steps) {
    // Nobody's home screen and no other app is touched or filmed.
    XCTAssertTrue([app waitForState:XCUIApplicationStateRunningForeground timeout:20], @"the game is not in front"); XCTAssertTrue(seen(), @"the lock screen is in front of the game");
    if (safari && (s[@"fingers"] || s[@"shot"])) { XCUIElement *web = app.webViews.firstMatch; XCTAssertTrue([web waitForExistenceWithTimeout:10], @"Safari shows no page"); part = web.frame; XCTAssertFalse(CGRectIsEmpty(part), @"Safari shows no page"); }
    if (s[@"wait"]) [NSThread sleepForTimeInterval:[s[@"wait"] doubleValue] / 1000];
    else if (s[@"fingers"]) {
      // It takes points as the phone stands upright, whichever way it is told that the picture lies.
      NSInteger lies = app.interfaceOrientation; CGSize wide = app.frame.size; XCSynthesizedEventRecord *all = [[NSClassFromString(@"XCSynthesizedEventRecord") alloc] initWithName:@"fingers" interfaceOrientation:UIInterfaceOrientationPortrait];
      for (NSArray *path in s[@"fingers"]) { XCPointerEventPath *f = nil; for (NSArray *p in path) {
        double t = [p[0] doubleValue] / 1000; if (p.count < 3) { [f liftUpAtOffset:t]; continue; } double x = [p[1] doubleValue] / scale + part.origin.x, y = [p[2] doubleValue] / scale + part.origin.y;
        CGPoint at = lies == UIInterfaceOrientationLandscapeRight ? CGPointMake(wide.height - y, x) : lies == UIInterfaceOrientationLandscapeLeft ? CGPointMake(y, wide.width - x) : lies == UIInterfaceOrientationPortraitUpsideDown ? CGPointMake(wide.width - x, wide.height - y) : CGPointMake(x, y);
        if (f) [f moveToPoint:at atOffset:t]; else f = [[NSClassFromString(@"XCPointerEventPath") alloc] initForTouchAtPoint:at offset:t]; } [all addPointerEventPath:f]; }
      NSError *e = nil; XCTAssertTrue([all synthesizeWithError:&e], @"%@", e);
    } else if (s[@"text"]) { // `typeText:` of the app asks for a field that has the keyboard, and that of a game is none XCTest sees
      XCPointerEventPath *f = [[NSClassFromString(@"XCPointerEventPath") alloc] initForTextInput]; [f typeText:s[@"text"] atOffset:0 typingSpeed:20 shouldRedact:NO]; NSError *e = nil;
      XCSynthesizedEventRecord *all = [[NSClassFromString(@"XCSynthesizedEventRecord") alloc] initWithName:@"text" interfaceOrientation:UIInterfaceOrientationPortrait]; [all addPointerEventPath:f]; XCTAssertTrue([all synthesizeWithError:&e], @"%@", e);
    }
    else if (s[@"away"]) { [XCUIDevice.sharedDevice pressButton:XCUIDeviceButtonHome]; [NSThread sleepForTimeInterval:[s[@"away"] doubleValue] / 1000]; [app activate]; }
    else if (s[@"turn"]) { XCUIDevice.sharedDevice.orientation = [@{ @"upright": @(UIDeviceOrientationPortrait), @"left": @(UIDeviceOrientationLandscapeLeft), @"right": @(UIDeviceOrientationLandscapeRight) }[s[@"turn"]] integerValue]; [NSThread sleepForTimeInterval:1.5]; }
    else if (s[@"shot"]) {
      // The whole screen, for a picture of the app alone is cut when it lies on its side; drawn once more, so that its top is up in the file itself.
      UIImage *im = XCUIScreen.mainScreen.screenshot.image; UIGraphicsImageRendererFormat *f = [UIGraphicsImageRendererFormat preferredFormat]; f.scale = im.scale; f.opaque = YES; f.preferredRange = UIGraphicsImageRendererFormatRangeStandard;
      NSData *png = [[[UIGraphicsImageRenderer alloc] initWithSize:safari ? part.size : im.size format:f] PNGDataWithActions:^(UIGraphicsImageRendererContext *c) { [im drawAtPoint:CGPointMake(-part.origin.x, -part.origin.y)]; }];
      XCTAttachment *a = [XCTAttachment attachmentWithUniformTypeIdentifier:@"public.png" name:s[@"shot"] payload:png userInfo:nil]; a.lifetime = XCTAttachmentLifetimeKeepAlways; [self addAttachment:a];
    }
  }
}
@end
