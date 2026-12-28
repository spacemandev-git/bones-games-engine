// Fingers on the glass of an iPhone, and pictures of its screen: Apple gives both only to a test of the user interface. tools/agent/iphone.mjs builds this once, runs it for each
// `bones phone play` and `picture`, and hands over what to do. It is an app of its own beside the game, for trying only, and no part of what goes to a store.
#import <XCTest/XCTest.h>
// XCTest's own way to play several fingers at once, each at its time. Its public calls know one finger and wait after each step.
@interface XCPointerEventPath : NSObject
- (instancetype)initForTouchAtPoint:(CGPoint)p offset:(double)s;
- (void)moveToPoint:(CGPoint)p atOffset:(double)s;
- (void)liftUpAtOffset:(double)s;
@end
@interface XCSynthesizedEventRecord : NSObject
- (instancetype)initWithName:(NSString *)name interfaceOrientation:(NSInteger)o;
- (void)addPointerEventPath:(XCPointerEventPath *)p;
- (BOOL)synthesizeWithError:(NSError **)e;
@end
@interface XCUIApplication (Turn)
@property (readonly) NSInteger interfaceOrientation;
@end

@interface Touch : XCTestCase @end
@implementation Touch
// BONES_APP is the id of the game; BONES_STEPS a list of { wait: ms }, { fingers: [[[ms, x, y] …, [ms]] …] } in pixels, the last entry lifting it, { text }, { away: ms }, { turn } and { shot: name }.
- (void)testSteps {
  NSDictionary *env = NSProcessInfo.processInfo.environment; self.continueAfterFailure = NO; double scale = UIScreen.mainScreen.scale;
  NSArray *steps = [NSJSONSerialization JSONObjectWithData:[env[@"BONES_STEPS"] dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL]; XCTAssertNotNil(steps);
  XCUIApplication *app = [[XCUIApplication alloc] initWithBundleIdentifier:env[@"BONES_APP"]]; if (app.state != XCUIApplicationStateRunningForeground) [app activate];
  for (NSDictionary *s in steps) {
    // Nobody's home screen and no other app is touched or filmed.
    XCTAssertTrue([app waitForState:XCUIApplicationStateRunningForeground timeout:20], @"the game is not in front");
    if (s[@"wait"]) [NSThread sleepForTimeInterval:[s[@"wait"] doubleValue] / 1000];
    else if (s[@"fingers"]) {
      XCSynthesizedEventRecord *all = [[NSClassFromString(@"XCSynthesizedEventRecord") alloc] initWithName:@"fingers" interfaceOrientation:app.interfaceOrientation];
      for (NSArray *path in s[@"fingers"]) { XCPointerEventPath *f = nil; for (NSArray *p in path) {
        double t = [p[0] doubleValue] / 1000; if (p.count < 3) { [f liftUpAtOffset:t]; continue; } CGPoint at = CGPointMake([p[1] doubleValue] / scale, [p[2] doubleValue] / scale);
        if (f) [f moveToPoint:at atOffset:t]; else f = [[NSClassFromString(@"XCPointerEventPath") alloc] initForTouchAtPoint:at offset:t]; } [all addPointerEventPath:f]; }
      NSError *e = nil; XCTAssertTrue([all synthesizeWithError:&e], @"%@", e);
    } else if (s[@"text"]) [app typeText:s[@"text"]];
    else if (s[@"away"]) { [XCUIDevice.sharedDevice pressButton:XCUIDeviceButtonHome]; [NSThread sleepForTimeInterval:[s[@"away"] doubleValue] / 1000]; [app activate]; }
    else if (s[@"turn"]) { XCUIDevice.sharedDevice.orientation = [@{ @"upright": @(UIDeviceOrientationPortrait), @"left": @(UIDeviceOrientationLandscapeLeft), @"right": @(UIDeviceOrientationLandscapeRight) }[s[@"turn"]] integerValue]; [NSThread sleepForTimeInterval:1.5]; }
    else if (s[@"shot"]) {
      // The whole screen, for a picture of the app alone is cut when it lies on its side; drawn once more, so that its top is up in the file itself.
      UIImage *im = XCUIScreen.mainScreen.screenshot.image; UIGraphicsImageRendererFormat *f = [UIGraphicsImageRendererFormat preferredFormat]; f.scale = im.scale; f.opaque = YES; f.preferredRange = UIGraphicsImageRendererFormatRangeStandard;
      NSData *png = [[[UIGraphicsImageRenderer alloc] initWithSize:im.size format:f] PNGDataWithActions:^(UIGraphicsImageRendererContext *c) { [im drawAtPoint:CGPointZero]; }];
      XCTAttachment *a = [XCTAttachment attachmentWithUniformTypeIdentifier:@"public.png" name:s[@"shot"] payload:png userInfo:nil]; a.lifetime = XCTAttachmentLifetimeKeepAlways; [self addAttachment:a];
    }
  }
}
@end
